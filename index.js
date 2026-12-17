import express from 'express'
import ConnectToDatabase from './src/config/database_connection.js'
import router from './src/routes/route.js'
const app = express()
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import cookieparser from 'cookie-parser'
import helmet from 'helmet'
import cors from 'cors'

app.set("trust proxy", 1)
app.use(helmet())
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true
}))
app.use(cookieparser())
app.use(express.json())
app.use(express.urlencoded({extended: false}))

app.use('/api/auth', router)



const PORT = process.env.PORT || 8000
async function start_server() {
    try {
        await ConnectToDatabase();

        app.listen(PORT, () => {
            console.log(`Server started... ${PORT}`);
        });

    } catch (error) {
        console.log(error.message);
        process.exit(1);
    }
}

start_server();