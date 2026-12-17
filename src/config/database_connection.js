import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

async function ConnectToDatabase(){
   try {
     await mongoose.connect(process.env.MONGO_URL)
     console.log('Mongoose Connected');
   } catch (error) {
    console.log('Something wrong database connection');
    
     throw error
   }
}

export default ConnectToDatabase