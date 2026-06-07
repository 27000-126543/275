import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { Types } from 'mongoose';

export interface LoginParams {
  username: string;
  password: string;
}

export interface RegisterParams {
  username: string;
  password: string;
  name: string;
  role: string;
  unit: string;
  phone: string;
  email?: string;
  skills?: string[];
  team?: string;
}

export const login = async (params: LoginParams): Promise<any> => {
  const { username, password } = params;

  const user = await User.findOne({ username });
  if (!user) {
    throw new Error('用户名或密码错误');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error('用户名或密码错误');
  }

  const token = (jwt as any).sign(
    {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      unit: user.unit,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  await User.findByIdAndUpdate(user._id, { lastLogin: new Date(), status: 'on_duty' });

  return {
    token,
    user: {
      id: user._id,
      username: user.username,
      name: user.name,
      role: user.role,
      unit: user.unit,
      team: user.team,
      skills: user.skills,
      phone: user.phone,
      email: user.email,
    },
  };
};

export const register = async (params: RegisterParams): Promise<any> => {
  const { username, password, name, role, unit, phone, email, skills = [], team } = params;

  const existingUser = await User.findOne({ username });
  if (existingUser) {
    throw new Error('用户名已存在');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = new User({
    username,
    password: hashedPassword,
    name,
    role,
    unit,
    phone,
    email,
    skills,
    team,
    status: 'off_duty',
  });

  await user.save();

  return {
    id: user._id,
    username: user.username,
    name: user.name,
    role: user.role,
    unit: user.unit,
  };
};

export const getUsers = async (filters: any = {}): Promise<any[]> => {
  return User.find(filters, '-password')
    .sort({ unit: 1, name: 1 })
    .lean();
};

export const updateUserStatus = async (
  userId: string,
  status: 'on_duty' | 'off_duty' | 'busy' | 'leave'
): Promise<any> => {
  return User.findByIdAndUpdate(userId, { status }, { new: true, select: '-password' });
};
