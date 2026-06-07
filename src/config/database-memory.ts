import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { config } from './index';

let mongoServer: MongoMemoryServer | null = null;

export const connectDB = async (): Promise<void> => {
  try {
    try {
      await mongoose.connect(config.mongodbUri);
      console.log('✅ MongoDB connected successfully (local)');
      return;
    } catch (localError) {
      console.log('⚠️  本地MongoDB不可用，正在启动内存MongoDB...');
    }

    mongoServer = await MongoMemoryServer.create({
      instance: {
        port: 27017,
        dbName: 'space-launch-system',
      },
    });

    const uri = mongoServer.getUri();
    console.log('📦 内存MongoDB URI:', uri);

    await mongoose.connect(uri);
    console.log('✅ MongoDB connected successfully (in-memory)');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('✅ MongoDB disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting MongoDB:', error);
  }
};
