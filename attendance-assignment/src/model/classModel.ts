
interface IClassModel{
    classname:string,
    teacherId:string,
    studentsId:string[]
}
import mongoose from 'mongoose'

const classSchema = new mongoose.Schema({
    classname: { type: String, required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User',required:true },
    studentsId: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
})

export default (mongoose.models.Class as mongoose.Model<IClassModel>) || mongoose.model('Class', classSchema)
