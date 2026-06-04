import { Router } from 'express';
import type { Request, Response } from 'express';
import { queryRows, queryOne, query } from '../../db/index.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const items = await queryRows(
      'SELECT * FROM saved_trips WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    // Map to frontend interface
    const formatted = items.map((item) => ({
      id: item.id,
      title: item.title,
      type: item.item_type,
      location: item.location,
      price: item.price,
      image: item.image,
      savedAt: item.created_at,
    }));

    res.json(formatted);
  } catch (_error) {
    res.status(500).json({ error: 'Failed to fetch saved trips' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { title, type, location, price, image, conversationId } = req.body;

  try {
    const item = await queryOne(
      `INSERT INTO saved_trips (user_id, conversation_id, item_type, title, location, price, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, conversationId || null, type, title, location, price, image]
    );

    res.status(201).json({
      id: item?.id,
      title: item?.title,
      type: item?.item_type,
      location: item?.location,
      price: item?.price,
      image: item?.image,
      savedAt: item?.created_at,
    });
  } catch (_error) {
    res.status(500).json({ error: 'Failed to save trip' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { id } = req.params;

  try {
    await query('DELETE FROM saved_trips WHERE id = $1 AND user_id = $2', [id, userId]);
    res.status(204).send();
  } catch (_error) {
    res.status(500).json({ error: 'Failed to delete saved trip' });
  }
});

export { router as savedTripsRoutes };
