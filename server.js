require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

// simple request logger
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_KEY in .env');
  // do not exit automatically in dev — just warn
}

const supabase = createClient(SUPABASE_URL || '', SUPABASE_KEY || '');

// serve static frontend: put index.html in ./public
app.use(express.static(path.join(__dirname, 'public')));

// helper to send and log errors
function handleError(res, err, note) {
  console.error('ERROR', note || '', err);
  // send error message (don't leak secrets)
  return res.status(500).json({ error: (err && err.message) || String(err) });
}

// GET all items
app.get('/api/items', async (req, res) => {
  try {
    const { data, error } = await supabase.from('items').select('*');
    if (error) {
      console.error('Supabase select error:', error);
      return handleError(res, error, 'select items');
    }
    return res.json(data || []);
  } catch (err) {
    return handleError(res, err, 'unexpected GET /api/items error');
  }
});

// POST create item
app.post('/api/items', async (req, res) => {
  try {
    const payload = req.body || {};
    const { data, error } = await supabase.from('items').insert([payload]).select();
    if (error) {
      console.error('Supabase insert error:', error);
      return handleError(res, error, 'insert item');
    }
    // return first inserted record
    return res.status(201).json((data && data[0]) || data);
  } catch (err) {
    return handleError(res, err, 'unexpected POST /api/items error');
  }
});

// PUT update item by id
app.put('/api/items/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { data, error } = await supabase.from('items').update(req.body).eq('id', id).select();
    if (error) {
      console.error('Supabase update error:', error);
      return handleError(res, error, 'update item');
    }
    return res.json((data && data[0]) || {});
  } catch (err) {
    return handleError(res, err, 'unexpected PUT /api/items/:id error');
  }
});

// DELETE item by id
app.delete('/api/items/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { error } = await supabase.from('items').delete().eq('id', id);
    if (error) {
      console.error('Supabase delete error:', error);
      return handleError(res, error, 'delete item');
    }
    return res.json({ ok: true });
  } catch (err) {
    return handleError(res, err, 'unexpected DELETE /api/items/:id error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));

