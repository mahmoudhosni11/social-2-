import { Router } from 'express';
import { userController } from './user.controller';
import { authenticate } from '../../Middleware/auth.middleware';
import { validate } from '../../Middleware/validation.middleware';
import { uploadProfilePic } from '../../Middleware/upload.middleware';
import {
  updateProfileSchema,
  updatePasswordSchema,
  updatePrivacySchema,
  targetUserParamSchema,
  searchUserQuerySchema,
} from './user.validation';

const router = Router();

router.get('/profile', authenticate, userController.getMyProfile);
router.get('/profile/:targetId', authenticate, validate(targetUserParamSchema), userController.getUserProfile);
router.patch('/profile', authenticate, validate(updateProfileSchema), userController.updateProfile);
router.patch('/update-password', authenticate, validate(updatePasswordSchema), userController.updatePassword);
router.patch('/privacy', authenticate, validate(updatePrivacySchema), userController.updatePrivacy);
router.post('/follow/:targetId', authenticate, validate(targetUserParamSchema), userController.follow);
router.post('/unfollow/:targetId', authenticate, validate(targetUserParamSchema), userController.unfollow);
router.get('/search', authenticate, validate(searchUserQuerySchema), userController.search);
router.get('/suggestions', authenticate, userController.getSuggestions);
router.patch(
  '/profile-picture',
  authenticate,
  uploadProfilePic.single('profilePic'),
  userController.uploadProfilePic
);
router.patch(
  '/cover-pictures',
  authenticate,
  uploadProfilePic.array('coverPictures', 5),
  userController.uploadCoverPics
);
router.delete('/profile-picture', authenticate, userController.deleteProfilePic);
router.patch('/deactivate', authenticate, userController.deactivateAccount);
router.delete('/account', authenticate, userController.deleteAccount);

export default router;
