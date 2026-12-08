// Seeds 3 hubs (one not operational), one delivery agent and one admin.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');

const hubs = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad Sorting Hub', city: 'Ahmedabad', pincode: '380009', isOperational: true },
  { name: 'Vadodara Depot', city: 'Vadodara', pincode: '390001', isOperational: false },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
  }

  // Staff accounts get their role written directly: the register endpoint only creates customers.
  const staff = [
    { role: 'agent', name: 'Delivery Agent', phone: '9000000001', email: process.env.SEED_AGENT_EMAIL, password: process.env.SEED_AGENT_PASSWORD },
    { role: 'admin', name: 'SwiftParcel Admin', phone: '9000000002', email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD },
  ];
  for (const { email, password, ...rest } of staff) {
    if (!email || !password) {
      console.log(`SEED_${rest.role.toUpperCase()}_EMAIL / _PASSWORD not set: skipped ${rest.role} account`);
      continue;
    }
    const hash = await bcrypt.hash(password, 10);
    await Customer.updateOne({ email }, { $set: { ...rest, email, password: hash } }, { upsert: true });
    console.log(`${rest.role} account ready: ${email}`);
  }

  await Promise.all([Customer.syncIndexes(), Hub.syncIndexes(), Parcel.syncIndexes()]);
  console.log(`Hubs seeded: ${await Hub.countDocuments()}`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
