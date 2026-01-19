import type { Request, Response, NextFunction, RequestHandler } from "express";
import jwt, {  type JwtPayload } from "jsonwebtoken";

export const authCheck =
  (roles: "student" | "teacher" | "allowAll"): RequestHandler =>
  async (req: Request, res: Response, next: NextFunction) => {
    
    
      const authHeader = req.headers.authorization;

if (!authHeader) {
  return res.status(401).json({ message: "Authorization header missing" });
}

if (!authHeader.startsWith("Bearer ")) {
  return res.status(401).json({ message: "Invalid authorization format" });
}

    try {
      const token = authHeader.split(" ")[1];
     
  
      if (!token) {
        return res.status(401).json({ message: "Token missing" });
      }
      const decode=jwt.verify(token,process.env.SECRET!) as JwtPayload
      req.user={
        userId:decode.userId,
        role:decode.role
      }
      if(decode.role==roles){
        next()
      }
      else if(roles==="allowAll"){
        next()
      }
      else{
        return res.status(400).json({success:false,error:"can not access with this role"})
      }
        
    } catch (error) {
      return res.status(401).json({error:"Authorization failed"})
    }

     
      
    
  };
