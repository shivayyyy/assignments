import mongoose from 'mongoose'
interface IUser {
  name: string;
  email: string;
  password: string;
  role: string;
}
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['teacher', 'student'], default: 'student' }
}, { timestamps: true })

export default (mongoose.models.User as mongoose.Model<IUser> ) || mongoose.model<IUser>('User', userSchema)