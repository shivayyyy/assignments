import express, { json } from "express"
import { dbConnect } from "./db/dbConnect.js"
import dotenv from "dotenv";
dotenv.config();
import userModel from "./model/userModel.js";
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import cors from "cors";
import { authCheck } from "./middleware/authCheck.js";
import classModel from "./model/classModel.js";
import classRouter from "./router/classRoute.js";
import { WebSocketServer } from "ws";
import type { ActiveSession, scoketMess } from "./types/allTypes.js";
import { wsauthCheck } from "./utils/wsAuthCheck.js";
import { sentToAllExceptMe, sentToRole } from "./utils/wsUtils.js";
import { attendance } from "./model/attendanceModel.js";


let activeSession:ActiveSession|null=null;

const app=express()
app.use(express.json())
app.use(cors({
  origin: "*"
}));


dbConnect();
app.get('/checkAuth',authCheck("student"),(req,res)=>{
    try {
        return res.json({message:"completed"})
    } catch (error) {
        return res.json({error})
    }
})

app.post('/auth/signup',async(req,res)=>{
    const{name,email,password,role}=req.body;
    if(!name||!password||!email||!role){
        return res.status(400).json({success:false,error:"Invalid or incomlete inputs"})
    }
    try {
        const emailExist=await userModel.findOne({email})
         if(emailExist) return res.status(409).json({success:false,error:"Email Already Registered"})
        const hashedPass=await bcrypt.hash(password,10)
       
        const newUser=new userModel({
            email,password:hashedPass,role,name
        })
        const saveUser=await newUser.save()
        const jwtPayload={
            userId:saveUser._id,
            role:saveUser.role
        }
        const token=jwt.sign(jwtPayload,process.env.SECRET!,{expiresIn:"7d"})
        res.setHeader("Authorization",`Bearer ${token}`)
        return res.status(201).json({success:true,"data":{id:saveUser._id,name:saveUser.name,email:saveUser.email,role:saveUser.role}})
    } catch (error) {
        console.log(error)
        return res.status(400).json({success:false,error:"Error while signing up",message:error})
    }
})

app.post('/auth/login',async(req,res)=>{
    const {email,password}=req.body;
    if(!email||!password)return res.status(409).json({"success": false,"error": "incomplete data"})
    try {
        const emailExist=await userModel.findOne({email})
        if(!emailExist) return res.json({"success": false,"error": "Invalid email or password"})
        const checkPass=await bcrypt.compare(password,emailExist.password)
        if(!checkPass){
            return res.status(400).json({"success": false,"error": "incomplete data"})
        }
        const jwtPayload={userId:emailExist.id,role:emailExist.role}
        console.log(process.env.SECRET)
        const token=jwt.sign(jwtPayload,process.env.SECRET!,{expiresIn:"7d"})
        res.setHeader("Authorization",`Bearer ${token}`)
        return res.status(201).json({success:true,data:{
            token
        }})

    } catch (error) {
        return res.json({success:false,error:"Something wrong with login route"})
    }
})

app.get("/students",authCheck("teacher"), async(req,res)=>{
    const user=req.user;
    try {
        const students=await userModel.find({role:"student"}).select('_id name email')
        return res.json({success:true,data:students})
    } catch (error) {
        return res.status(400).json({success:false,error:"unable to get students"})
    }
})

app.use('/class',classRouter)

app.post('/attendance/start',authCheck('teacher'),async(req,res)=>{
    const {classId}=req.body;
    if(!classId)return res.status(401).json({success:false,error:"classid is missing to start attendance"})
    try {
        const classExist=await classModel.findById(classId)
        if(!classExist)return res.status(401).json({success:false,error:"this class doesn't exist"})
        activeSession={
            classId,
            startedAt:Date.now().toString(),
            attendance:{}
        }
        return res.json({success:true,data:{
            classId,
            startedAt:Date.now()
        }})
    } catch (error) {
        return res.status(500).json({success:false,error:"something wrong with the attendance part"})
    }
})

app.listen(3002)

//websocket sever
const wss = new WebSocketServer({ port: 4600 });

console.log("WebSocket server running on ws://localhost:4600");


wss.on("connection",(client,req)=>{
  const token=req.url?.split("=")[1]
  console.log(token)
  if(!token){
    client.close(1008,"missing token")
    return;
  }
  wsauthCheck({token:token,ws:client})
  //events 
  client.on('message',async(data)=>{
    const message:scoketMess=JSON.parse(data.toString()) ;
    const events=message.event;
    if(events==="ATTENDANCE_MARKED"){
        //check for session and teacher role
        if(!activeSession || client.user?.role!=="teacher"){
            client.send(JSON.stringify({
            success: false,
            error: "You don't have access"
            }));
            return;
        }
        const studentId=message.data?.studentId;
        const status=message.data?.status;
        if(!studentId||!status){
            client.send(JSON.stringify({
            success: false,
            error: "incomplete data provided"
            }));
            return;
        }
        activeSession.attendance[studentId]=status;
        const resPayload={
            "event": "ATTENDANCE_MARKED",
            "data": {
                "studentId": studentId,
                "status": status
            }
        }
        sentToAllExceptMe({clientSocket:client,wss,payload:resPayload})
    }

    if(events==="TODAY_SUMMARY"){
        //verify teacher  and active session
        if(!activeSession || client.user?.role!=="teacher"){
            client.send(JSON.stringify({
            success: false,
            error: "You don't have access"
            }));
            return;
        }
        const totalStd=Object.keys(activeSession.attendance).length;
        const presentStd=Object.values(activeSession.attendance).filter((status)=>status==="PRESENT").length
        const payload={
            "event": "TODAY_SUMMARY",
            "data": {
                "present":presentStd,
                "absent":totalStd-presentStd,
                "total":totalStd
            }
        
    }
    sentToAllExceptMe({clientSocket:client,wss,payload})


    }

    if(events==="MY_ATTENDANCE"){
        //check for student & activesession
        if(client.user?.role!=='student'||!activeSession ||!activeSession?.attendance){
            client.send(JSON.stringify({
            success: false,
            error: "You don't have access"
            }));
            return;
        }
        //check if he exist or not in attendance
        const user=client.user?.userId
        const status=activeSession.attendance.user;
        if(!status){
            client.send(JSON.stringify({
            "event": "MY_ATTENDANCE",
            "data":{
                "status":"not marked yet"
            }
            }));
            return;
        }
        client.send(JSON.stringify({
            "event": "MY_ATTENDANCE",
            "data":{
                "status":status
            }
            }));
            
    }

    if(events==="DONE"){
        //verify teacher
        if(client.user?.role!=='teacher'||!activeSession ||!activeSession?.attendance){
            client.send(JSON.stringify({
            success: false,
            error: "You don't have access"
            }));
            return;
        }
        //get all student from mongo and mark absent if not available
        const classs=await classModel.findById(activeSession.classId);
        for (const student in classs?.studentsId){
            const id=student.toString();
            if(!activeSession.attendance[id]){
                activeSession.attendance[id]="ABSENT"
            }
        }

        
        
        //add to db
        const records = Object.entries(activeSession.attendance).map(
        ([studentId, status]) => ({
            classId: activeSession?.classId,
            studentId,
            status,
        })
        );

        await attendance.insertMany(records);
        //calculare summary
        const totalPresent=records.filter((data)=>data.status==="PRESENT").length;
        const totalAbsent=records.filter((data)=>data.status==="ABSENT").length;
        const resPayload={
        "event": "DONE",
        "data": {
            "message": "Attendance persisted",
            "present": totalPresent,
            "absent": totalAbsent,
            "total": totalAbsent+totalPresent
        }

        }
        //clear session
        activeSession=null;
        //brodcast message to all 
        sentToAllExceptMe({wss,clientSocket:client,payload:resPayload})
    }


})

})



