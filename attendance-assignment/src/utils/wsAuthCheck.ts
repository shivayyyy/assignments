import jwt from "jsonwebtoken"
import type { SocketUser } from "../types/allTypes.js"
import type WebSocket from "ws"


interface authcheckProps{
    token:string;
    ws:WebSocket;
    role?:'teacher'|'student'
    
}


export const wsauthCheck=async(props:authcheckProps)=>{
    const{token,ws,role}=props;

   
    try {
        //jwt verfication
        const decodedData=jwt.verify(token,process.env.SECRET!) as SocketUser
        
        
            ws.user={
            userId:decodedData.userId,
            role:decodedData.role,
        
        }

        //role verification
        
        if (role && decodedData.role !== role) {
            ws.send(JSON.stringify({
                type: "error",
                message: "Role not authorized"
            }));
            ws.close(1008, "Forbidden");
            return;
            }
        
    } catch (error) {
       
        ws.close(1008, "Invalid or expired token");
}

    
    
}