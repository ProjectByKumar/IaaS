require('dotenv').config({ path: './src/.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/user'); // adjust path as needed
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const password = 'Sangreal@2017';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = new User({
      email: 'info@upgradesolutions.org',
      passwordHash,
      role: 'candidate',
      firstName: 'Asheesh',
      lastName: 'Tripathi',
      isEmailVerified: true,
      provider: 'local'
    });

    await user.save();
    console.log('✅ Test user created');
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('❌ Failed to create test user:', err);
    mongoose.disconnect();
  });
