import mongoose from 'mongoose'
const {Schema} = mongoose
export const roles = ['Administrator','Operations Manager','Dispatcher','Customer Support']
export const Staff = mongoose.model('Staff',new Schema({
  email:{type:String,unique:true},password:String,role:{type:String,enum:roles},active:{type:Boolean,default:true}
}))
export const Session = mongoose.model('Session',new Schema({
  hash:{type:String,unique:true}, staff:{type:Schema.Types.ObjectId,ref:'Staff'},expiresAt:{type:Date,expires:0}
}))
const submission = new Schema({
  reference:{type:String,unique:true},kind:String,payload:String,status:String,expiresAt:{type:Date,expires:0}, idempotency:{type:String,unique:true},
  history:[{_id:false,actor:Schema.Types.ObjectId,from:String,to:String,at:Date}]
},{timestamps:true})
submission.index({kind:1,status:1,createdAt:-1})
export const Submission = mongoose.model('Submission',submission)
const content = new Schema({kind:String,slug:String,value:Schema.Types.Mixed,history:[{_id:false,actor:Schema.Types.ObjectId,at:Date}]},{timestamps:true})
content.index({kind:1,slug:1},{unique:true})
export const Content = mongoose.model('Content',content)
export const Audit = mongoose.model('Audit',new Schema({
  actor:Schema.Types.ObjectId,action:String,target:String,expiresAt:{type:Date,expires:0}
},{timestamps:true}))
