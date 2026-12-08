const NodeCache = require('node-cache');

// One in-process cache shared by the whole app. Entries expire after 60 seconds.
const cache = new NodeCache({ stdTTL: 60 });

const HUBS_KEY = 'hubs:all';

module.exports = { cache, HUBS_KEY };
