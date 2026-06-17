import mongoose from 'mongoose';

let isConnected = false; 

export const connectToDB = async () => {
    if (!process.env.MONGODB_URI) {
        console.error("Database connection string missing in .env file.");
        process.exit(1); 
    }

    if (isConnected) {
        console.log("Using existing database connection.");
        return;
    }

    try {
        const options = {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
        };

        const db = await mongoose.connect(process.env.MONGODB_URI, options);
        
        isConnected = db.connections[0].readyState === 1;
        console.log("MongoDB connected successfully.");

    } catch (error) {
        console.error("Error connecting to MongoDB:", error.message);
        throw error; 
    }
};

mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.log("MongoDB connection lost. Reconnecting...");
});

mongoose.connection.on('error', (err) => {
    console.error("MongoDB runtime error:", err.message);
});

export default connectToDB;