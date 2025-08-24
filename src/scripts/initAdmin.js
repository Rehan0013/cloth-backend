const User = require('../models/User.model');

/**
 * Ensures an admin user exists that mirrors ADMIN_EMAIL/ADMIN_PASSWORD.
 * If you prefer only env-admin (JWT only), you can skip this.
 */
module.exports = async function initAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

  let admin = await User.findOne({ email: ADMIN_EMAIL });
  if (!admin) {
    admin = new User({
      name: 'Administrator',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      isVerified: true
    });
    await admin.save();
    console.log('Admin user initialized from env.');
  } else if (admin.role !== 'admin' || !admin.isVerified) {
    admin.role = 'admin';
    admin.isVerified = true;
    await admin.save();
    console.log('Admin user updated/verified.');
  }
};
