import { Router } from "express";

import { authCheck } from "../middleware/authCheck.js";
import classModel from "../model/classModel.js";
import mongoose from "mongoose";

import { attendance } from "../model/attendanceModel.js";


const classRouter:Router=Router()

classRouter.post('/',authCheck("teacher"),async(req,res)=>{
    const{classname}=req.body;
    const user=req.user;
    if(!user) return res.status(401).json({ success: false, error: "Unauthorized" });
    if(!classname) return res.status(400).json({success:false,error:'invalid class name'})
       

    try {
        const classDetails=new classModel({
            classname,
            teacherId:user.userId
        })
        const savedDetails=await classDetails.save();
        return res.json({success:true,data:{
            id:savedDetails._id,
            teacherId:user.userId,
            studentsId:savedDetails.studentsId
        }})
    } catch (error) {
        return res.status(400).json({success:false,error:"failed to create class"})
    }

})

classRouter.post('/:id/add-student',authCheck("teacher"),async(req, res)=>{
    const {students}=req.body;
    const {id}=req.params;
    const classId=id;
    if(!classId) return res.json({success:false,error:"notvalid input "})
    if(!Array.isArray(students))return res.json({success:false,error:"students must be an array"})

    try {
        const classDetails=await classModel.findById(classId)
        if(!classDetails)return res.json({success:false,error:`no class exist with this id:${classId}`})
        console.log(classDetails.teacherId.toString())
        console.log(req.user?.userId)
        if(!(classDetails.teacherId.toString()===req.user?.userId)) return res.json({success:false,error:"You can not add students only owner can do this"})
        const isValid = students.every(
            (id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id)
        );
        if (!isValid) {
        return res.json({
            success: false,
            error: "students must be an array of valid ObjectIds"
        })

    }
        classDetails.studentsId.push(...students);
            await classDetails.save();
            return res.json({
                success:false,
                data:{
                    classname:classDetails.classname,
                    teacherId:classDetails.teacherId,
                    students:classDetails.studentsId
                }
            })
    } catch (error) {
        return res.status(401).json({success:false,error:"error while adding student/s"})
    }
    
}
)

classRouter.get('/:classId',authCheck("teacher"),async(req,res)=>{
    const {classId}=req.params;
    const user=req.user;
    console.log(classId)
    try {
        const classdetails=await classModel.findById(classId).populate({
            path: "studentsId",
            select: "_id name email"
        })
        if(!classdetails)return res.status(400).json({success:false,error:"no details found about this class"})
        
        //check for id present in student/teacher
        const teacher=classdetails.teacherId
        const students=classdetails.studentsId;
        const filtered=students.filter(student=>student.toString()===user?.userId)
        if(!(teacher.toString()==user?.userId) && (filtered.length==0)) return res.status(400).json({success:false,error:"you're not enrolled in this course"})
        return res.status(200).json({success:true,data:{
            id:classId,
            classname:classdetails.classname,
            teacherId:classdetails.teacherId,
            students:classdetails.studentsId
            
        }
})
    } catch (error) {
        return res.status(400).json({success:false,error:"something wrong while fetching class details"})
    }
})

classRouter.get('/:id/my-attendance',authCheck("student"),async(req,res)=>{
    const user=req.user;
    const {id}=req.params;
    if(!user||!id)return res.json({success:false,error:"class id is wrong"})
    try {
        const myData=await attendance.find({classId:id,studentId:user.userId}).select('classId status');
        return res.json({success:true,data:myData})

    } catch (error) {
        return res.json({success:false,error:"something wrong while fetching attendance"})
    }
})


export default classRouter;