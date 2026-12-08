// Seeds 3 hubs (one not operational) and one delivery agent.
// The agent's role is written straight into MongoDB: the register endpoint can only create customers.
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

  const { SEED_AGENT_EMAIL: email, SEED_AGENT_PASSWORD: password } = process.env;
  if (email && password) {
    const hash = await bcrypt.hash(password, 10);
    await Customer.updateOne(
      { email },
      { $set: { name: 'Delivery Agent', email, password: hash, phone: '9000000001', role: 'agent' } },
      { upsert: true }
    );
    console.log(`Agent account ready: ${email}`);
  } else {
    console.log('SEED_AGENT_EMAIL / SEED_AGENT_PASSWORD not set: skipped agent account');
  }

  await Promise.all([Customer.syncIndexes(), Hub.syncIndexes(), Parcel.syncIndexes()]);
  console.log(`Hubs seeded: ${await Hub.countDocuments()}`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
