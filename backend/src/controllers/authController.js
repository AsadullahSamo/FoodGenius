import * as authService from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const result = await authService.register({ name, email, password });
    return res.status(201).json({ success: true, message: 'User registered successfully', data: result });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return res.status(200).json({ success: true, message: 'Login successful', data: result });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const profile = await authService.getProfile(userId);
    return res.json({ success: true, message: 'Profile retrieved', data: profile });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await authService.updateProfile(userId, payload);
    return res.json({ success: true, message: 'Profile updated', data: row });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(userId, { currentPassword, newPassword });
    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function deleteProfile(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    await authService.deleteAccount(userId);
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const profile = await authService.getProfile(userId);
    return res.json({
      success: true,
      data: {
        user: { id: profile.id, name: profile.name, email: profile.email, profile_completed: profile.profile_completed }
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const { limit, offset } = req.query;
    const users = await authService.getAllUsers({ limit: Number(limit) || 100, offset: Number(offset) || 0 });
    return res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    await authService.forgotPassword({ email });
    return res.json({ success: true, message: 'Reset link has been sent to your email.' });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    await authService.resetPassword({ token, newPassword });
    return res.json({ success: true, message: 'Password has been reset successfully' });
  } catch (err) {
    next(err);
  }
}
