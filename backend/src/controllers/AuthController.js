const axios = require('axios');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
require('dotenv').config();

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;
const FACEBOOK_CLIENT_ID = process.env.FACEBOOK_CLIENT_ID;
const FACEBOOK_CLIENT_SECRET = process.env.FACEBOOK_CLIENT_SECRET;
const FACEBOOK_REDIRECT_URI = process.env.FACEBOOK_REDIRECT_URI;

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role }, 
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
};

const createOrUpdateSocialUser = async ({ email, name }) => {
  if (!email) {
    throw new Error('E-mail é necessário para login social');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const [user, created] = await User.findOrCreate({
    where: { email: normalizedEmail },
    defaults: {
      name: name?.trim() || normalizedEmail,
      email: normalizedEmail,
      password: crypto.randomBytes(16).toString('hex'),
      role: 'customer',
    },
  });

  if (!created && name && !user.name) {
    user.name = name.trim();
    await user.save();
  }

  return user;
};

exports.redirectGoogle = (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return res.status(500).json({ message: 'Google OAuth is not configured.' });
  }

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};

exports.googleCallback = async (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return res.status(500).json({ message: 'Google OAuth is not configured.' });
  }

  const code = req.query.code;
  if (!code) {
    return res.status(400).json({ message: 'No code provided by Google.' });
  }

  try {
    const tokenResponse = await axios.post(
      'https://oauth2.googleapis.com/token',
      new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const accessToken = tokenResponse.data.access_token;
    const profileResponse = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const profile = profileResponse.data;
    const user = await createOrUpdateSocialUser({
      email: profile.email,
      name: profile.name || profile.email,
    });

    const token = generateToken(user);
    const redirectUrl = `${FRONTEND_URL}/login?token=${encodeURIComponent(token)}&social=google`;
    return res.redirect(redirectUrl);
  } catch (error) {
    console.error('Google OAuth callback failed:', error.response?.data || error.message);
    return res.status(500).json({
      message: 'Google login failed',
      ...(process.env.NODE_ENV === 'development' && { error: error.response?.data || error.message }),
    });
  }
};

exports.redirectFacebook = (req, res) => {
  if (!FACEBOOK_CLIENT_ID || !FACEBOOK_CLIENT_SECRET || !FACEBOOK_REDIRECT_URI) {
    return res.status(500).json({ message: 'Facebook OAuth is not configured.' });
  }

  const params = new URLSearchParams({
    client_id: FACEBOOK_CLIENT_ID,
    redirect_uri: FACEBOOK_REDIRECT_URI,
    state: crypto.randomBytes(8).toString('hex'),
    response_type: 'code',
    scope: 'email,public_profile',
  });

  res.redirect(`https://www.facebook.com/v16.0/dialog/oauth?${params.toString()}`);
};

exports.facebookCallback = async (req, res) => {
  if (!FACEBOOK_CLIENT_ID || !FACEBOOK_CLIENT_SECRET || !FACEBOOK_REDIRECT_URI) {
    return res.status(500).json({ message: 'Facebook OAuth is not configured.' });
  }

  const code = req.query.code;
  if (!code) {
    return res.status(400).json({ message: 'No code provided by Facebook.' });
  }

  try {
    const tokenResponse = await axios.get('https://graph.facebook.com/v16.0/oauth/access_token', {
      params: {
        client_id: FACEBOOK_CLIENT_ID,
        client_secret: FACEBOOK_CLIENT_SECRET,
        redirect_uri: FACEBOOK_REDIRECT_URI,
        code,
      },
    });

    const accessToken = tokenResponse.data.access_token;
    const profileResponse = await axios.get('https://graph.facebook.com/me', {
      params: {
        fields: 'id,name,email',
        access_token: accessToken,
      },
    });

    const profile = profileResponse.data;
    if (!profile.email) {
      throw new Error('Facebook did not return an email address.');
    }

    const user = await createOrUpdateSocialUser({
      email: profile.email,
      name: profile.name || profile.email,
    });

    const token = generateToken(user);
    const redirectUrl = `${FRONTEND_URL}/login?token=${encodeURIComponent(token)}&social=facebook`;
    return res.redirect(redirectUrl);
  } catch (error) {
    console.error('Facebook OAuth callback failed:', error.response?.data || error.message);
    return res.status(500).json({
      message: 'Facebook login failed',
      ...(process.env.NODE_ENV === 'development' && { error: error.response?.data || error.message }),
    });
  }
};
