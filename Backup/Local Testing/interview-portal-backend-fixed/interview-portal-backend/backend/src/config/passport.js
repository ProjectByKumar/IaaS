const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const LinkedInStrategy = require('passport-linkedin-oauth2').Strategy;
const User = require('../models/user');

console.log('OAuth Config - ClientID (LinkedIn):', process.env.LINKEDIN_CLIENT_ID);
console.log('OAuth Config - ClientSecret (LinkedIn):', process.env.LINKEDIN_CLIENT_SECRET);
console.log('OAuth Config - CallbackURL (LinkedIn):', 'http://localhost:3000/api/auth/linkedin/callback');

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

// Google Strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/api/auth/google/callback'
},
async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ providerId: profile.id, provider: 'google' });
    const email = profile.emails && profile.emails.length ? profile.emails[0].value : `${profile.id}@google.com`;
    if (!user) {
      user = await User.findOne({ email: email });
      if (user) {
        user.provider = 'google';
        user.providerId = profile.id;
      } else {
        user = new User({
          email: email,
          firstName: profile.name.givenName || 'Unknown',
          lastName: profile.name.familyName || '',
          provider: 'google',
          providerId: profile.id,
          isEmailVerified: profile.emails && profile.emails.length ? true : false,
          status: 'active',
          role: email === "educatioupgrade@gmail.com" ? "panelist" : "candidate"
        });
      }
      await user.save();
    }
    return done(null, user);
  } catch (err) {
    return done(err, null);
  }
}));

// GitHub Strategy
passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL: '/api/auth/github/callback',
  scope: ['user:email']
},
async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ providerId: profile.id, provider: 'github' });
    const email = profile.emails && profile.emails.length ? profile.emails[0].value : `${profile.username || profile.id}@github.com`;
    if (!user) {
      user = await User.findOne({ email: email });
      if (user) {
        user.provider = 'github';
        user.providerId = profile.id;
      } else {
        user = new User({
          email: email,
          firstName: profile.displayName ? profile.displayName.split(' ')[0] || profile.username || 'Unknown' : 'Unknown',
          lastName: profile.displayName ? (profile.displayName.split(' ')[1] || '') : '',
          provider: 'github',
          providerId: profile.id,
          isEmailVerified: profile.emails && profile.emails.length ? true : false,
          status: 'active',
          role: email === "educatioupgrade@gmail.com" ? "panelist" : "candidate"
        });
      }
      await user.save();
    }
    return done(null, user);
  } catch (err) {
    return done(err, null);
  }
}));

// LinkedIn Strategy
passport.use(new LinkedInStrategy({
  clientID: process.env.LINKEDIN_CLIENT_ID,
  clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
  callbackURL: 'http://localhost:3000/api/auth/linkedin/callback',
  scope: ['openid', 'profile', 'email'],
  passReqToCallback: true
},
async (req, accessToken, refreshToken, profile, done) => {
  console.log('LinkedIn OAuth - Request URL:', req.url);
  console.log('LinkedIn OAuth - Access Token:', accessToken);
  console.log('LinkedIn OAuth - Refresh Token:', refreshToken);
  console.log('LinkedIn OAuth - Profile (Raw):', JSON.stringify(profile, null, 2));
  try {
    if (!profile || !profile.id) {
      throw new Error('Profile data is missing or invalid from LinkedIn');
    }
    let user = await User.findOne({ providerId: profile.id, provider: 'linkedin' });
    const email = profile.emails && profile.emails.length ? profile.emails[0].value : `${profile.id}@linkedin.com`;
    console.log('Derived Email from Profile:', email);
    if (!user) {
      user = await User.findOne({ email: email });
      if (user) {
        user.provider = 'linkedin';
        user.providerId = profile.id;
      } else {
        user = new User({
          email: email,
          firstName: profile.name?.givenName || 'Unknown',
          lastName: profile.name?.familyName || '',
          provider: 'linkedin',
          providerId: profile.id,
          isEmailVerified: profile.emails && profile.emails.length ? true : false,
          status: 'active',
          role: email === "educatioupgrade@gmail.com" ? "panelist" : "candidate"
        });
        await user.save();
        console.log('New User Saved:', user._id);
      }
    } else {
      console.log('Existing User Found:', user._id);
    }
    return done(null, user);
  } catch (err) {
    console.error('LinkedIn Strategy Error:', err.message, err.stack);
    return done(err);
  }
}));

module.exports = passport;