interface IAttendanceSchema{
    classId:string;
    studentId:string;
    status:'absent'|'present'
}

import mongoose from "mongoose";

const attendSchema=new mongoose.Schema({
    classId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Class'
    },
    studentId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User'
    },
    status:{
        type:String,
        enum:['present', "absent"],
        default:'asbent'
    }

})

export const attendance= (mongoose.models.Attendance as mongoose.Model<IAttendanceSchema>) ||mongoose.model("Attendace",attendSchema)