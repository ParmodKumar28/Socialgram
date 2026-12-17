import mongoose from "mongoose";

const connectToDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { family: 4 });
    console.log("Mongodb connected successful!");
  } catch (error) {
    console.error("Error while connecting to database:", error);
  }
};

export default connectToDB;
