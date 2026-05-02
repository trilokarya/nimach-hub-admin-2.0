import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ==================== SERVE PAGES ====================
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// ==================== TEST API ====================
app.get('/api/test', (req, res) => {
  res.json({ success: true, message: 'API working!' });
});

// ==================== LOGIN ====================
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .eq('admin_id', username)
      .single();

    if (error || !data) {
      if (username === 'admin' && password === 'admin123') {
        return res.json({
          success: true,
          user: { name: 'Admin', role: 'admin' },
        });
      }
      return res
        .status(401)
        .json({ success: false, message: 'Invalid credentials' });
    }

    const decodedPassword = Buffer.from(
      data.password_hash,
      'base64'
    ).toString();
    if (decodedPassword === password) {
      res.json({
        success: true,
        user: { name: data.name, role: 'admin', admin_id: data.admin_id },
      });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Login error' });
  }
});

// ==================== ADMINS ====================
app.get('/api/admins', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admins', async (req, res) => {
  try {
    const { name, admin_id, password } = req.body;
    if (!name || !admin_id || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, Admin ID and Password required',
      });
    }
    const password_hash = Buffer.from(password).toString('base64');
    const { data, error } = await supabase
      .from('admins')
      .insert([
        { name, admin_id, password_hash, created_at: new Date().toISOString() },
      ])
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/admins/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, admin_id, password } = req.body;
    let updateData = { name, admin_id };
    if (password)
      updateData.password_hash = Buffer.from(password).toString('base64');
    const { data, error } = await supabase
      .from('admins')
      .update(updateData)
      .eq('id', id)
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/admins/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('admins').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== APP USERS ====================
app.get('/api/users', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, mobile, email } = req.body;
    if (!name)
      return res.status(400).json({ success: false, error: 'Name required' });
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          name,
          mobile: mobile || null,
          email: email || null,
          created_at: new Date().toISOString(),
        },
      ])
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, mobile, email } = req.body;
    const { data, error } = await supabase
      .from('users')
      .update({ name, mobile, email })
      .eq('id', id)
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== ARTICLES ====================
app.get('/api/articles', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/articles', upload.single('thumbnail'), async (req, res) => {
  try {
    const { headline, detail, youtube_link } = req.body;
    const file = req.file;
    if (!file)
      return res
        .status(400)
        .json({ success: false, error: 'Thumbnail required' });
    const fileName = `${Date.now()}-${file.originalname}`;
    const { error: uploadError } = await supabase.storage
      .from('article-thumbnails')
      .upload(fileName, file.buffer);
    if (uploadError) throw uploadError;
    const { data: publicUrlData } = supabase.storage
      .from('article-thumbnails')
      .getPublicUrl(fileName);
    const { data, error } = await supabase
      .from('articles')
      .insert([
        {
          headline,
          detail,
          youtube_link: youtube_link || null,
          thumbnail_url: publicUrlData.publicUrl,
          created_at: new Date().toISOString(),
        },
      ])
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/articles/:id', upload.single('thumbnail'), async (req, res) => {
  try {
    const { id } = req.params;
    const { headline, detail, youtube_link } = req.body;
    const file = req.file;
    const { data: existingArticle, error: fetchError } = await supabase
      .from('articles')
      .select('*')
      .eq('id', id)
      .single();
    if (fetchError || !existingArticle)
      return res
        .status(404)
        .json({ success: false, error: 'Article not found' });
    let thumbnail_url = existingArticle.thumbnail_url;
    if (file) {
      if (thumbnail_url) {
        const oldFileName = thumbnail_url.split('/').pop();
        await supabase.storage.from('article-thumbnails').remove([oldFileName]);
      }
      const fileName = `${Date.now()}-${file.originalname}`;
      const { error: uploadError } = await supabase.storage
        .from('article-thumbnails')
        .upload(fileName, file.buffer);
      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('article-thumbnails')
          .getPublicUrl(fileName);
        thumbnail_url = publicUrlData.publicUrl;
      }
    }
    const { data, error } = await supabase
      .from('articles')
      .update({
        headline: headline || existingArticle.headline,
        detail: detail || existingArticle.detail,
        youtube_link:
          youtube_link !== undefined
            ? youtube_link
            : existingArticle.youtube_link,
        thumbnail_url,
      })
      .eq('id', id)
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('articles').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== LIVE UPDATES ====================
app.get('/api/live', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('live_updates')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw error;
    res.json({ success: true, data: data && data[0] ? data[0] : null });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/live/all', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('live_updates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/live', async (req, res) => {
  try {
    const { content, youtube_link } = req.body;
    if (!content)
      return res
        .status(400)
        .json({ success: false, error: 'Content is required' });
    await supabase
      .from('live_updates')
      .update({ is_active: false })
      .neq('is_active', false);
    const { data, error } = await supabase
      .from('live_updates')
      .insert([
        {
          content,
          youtube_link: youtube_link || null,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/live/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { content, youtube_link } = req.body;
    const { data, error } = await supabase
      .from('live_updates')
      .update({
        content,
        youtube_link: youtube_link || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/live/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('live_updates').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== ADS ====================
app.get('/api/ads', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/ads', upload.single('image'), async (req, res) => {
  try {
    const { business_name } = req.body;
    const file = req.file;
    if (!file)
      return res.status(400).json({ success: false, error: 'Image required' });
    const fileName = `${Date.now()}-${file.originalname}`;
    const { error: uploadError } = await supabase.storage
      .from('ads-images')
      .upload(fileName, file.buffer);
    if (uploadError) throw uploadError;
    const { data: publicUrlData } = supabase.storage
      .from('ads-images')
      .getPublicUrl(fileName);
    const { data, error } = await supabase
      .from('ads')
      .insert([
        {
          business_name,
          image_url: publicUrlData.publicUrl,
          created_at: new Date().toISOString(),
        },
      ])
      .select();
    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/ads/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('ads').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== SLIDER ADS ====================
app.get('/api/slider-ads', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('slider_ads')
      .select('*')
      .order('slide_order', { ascending: true });

    if (error) throw error;
    res.json({ success: true, data: data || [] });
  } catch (error) {
    console.error('GET /api/slider-ads error:', error.message);
    res.json({ success: true, data: [] }); // Return empty array instead of error
  }
});

app.post('/api/slider-ads', upload.array('images', 5), async (req, res) => {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res
        .status(400)
        .json({ success: false, error: 'At least one image required' });
    }

    const uploadedAds = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = `slider-${Date.now()}-${i}-${file.originalname}`;
      const { error: uploadError } = await supabase.storage
        .from('slider-images')
        .upload(fileName, file.buffer);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('slider-images')
        .getPublicUrl(fileName);

      const { data, error } = await supabase
        .from('slider_ads')
        .insert([
          {
            image_url: publicUrlData.publicUrl,
            slide_order: i,
            is_active: true,
            created_at: new Date().toISOString(),
          },
        ])
        .select();

      if (error) throw error;
      uploadedAds.push(data[0]);
    }

    res.json({ success: true, data: uploadedAds });
  } catch (error) {
    console.error('POST /api/slider-ads error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/slider-ads/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: sliderAd, error: fetchError } = await supabase
      .from('slider_ads')
      .select('image_url')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    if (sliderAd && sliderAd.image_url) {
      const fileName = sliderAd.image_url.split('/').pop();
      await supabase.storage.from('slider-images').remove([fileName]);
    }

    const { error } = await supabase.from('slider_ads').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/slider-ads error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== STATS ====================
app.get('/api/stats', async (req, res) => {
  try {
    const { count: articles } = await supabase
      .from('articles')
      .select('*', { count: 'exact', head: true });
    const { count: ads } = await supabase
      .from('ads')
      .select('*', { count: 'exact', head: true });
    const { count: users } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });
    const { count: admins } = await supabase
      .from('admins')
      .select('*', { count: 'exact', head: true });
    res.json({
      success: true,
      stats: {
        articles: articles || 0,
        ads: ads || 0,
        users: users || 0,
        admins: admins || 0,
      },
    });
  } catch (error) {
    res.json({
      success: true,
      stats: { articles: 0, ads: 0, users: 0, admins: 0 },
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
