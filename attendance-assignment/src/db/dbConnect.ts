import mongoose from "mongoose";

export const dbConnect=async()=>{
    try {
        console.log(process.env.MONGO_URI)
        const connection=await mongoose.connect(process.env.MONGO_URI!)
        console.log("connection successful")
    } catch (error) {
        console.log("error while connecting to db")
    }
}