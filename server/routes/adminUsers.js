import { Router } from 'express';
import { addUser, editUser, getUsers, resetUserPin } from '../controllers/adminUsersController.js';

const router = Router();

router.get('/', getUsers);
router.post('/', addUser);
router.put('/:id', editUser);
router.post('/:id/reset-pin', resetUserPin);

export default router;
