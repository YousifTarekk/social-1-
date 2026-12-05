import { Router } from 'express';
import { authRoute } from './app/auth/route';
import { userRoute } from './app/user/route';


export const router = Router();

router.use('/auth', authRoute);
router.use('/user', userRoute);
