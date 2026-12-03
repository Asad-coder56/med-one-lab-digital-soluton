import { Router } from 'express';
import {
  createEmployee,
  getAttendanceNetworkInfo,
  listAttendance,
  listEmployees,
  resetEmployeePin,
  saveEmployee,
} from '../controllers/employeeController.js';

const router = Router();
router.get('/', listEmployees);
router.post('/', createEmployee);
router.get('/attendance/network', getAttendanceNetworkInfo);
router.get('/attendance', listAttendance);
router.post('/:id/pin', resetEmployeePin);
router.put('/:id', saveEmployee);

export default router;
