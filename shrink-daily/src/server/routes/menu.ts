import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createPost } from '../core/post';
import { resetTodayProgress } from '../core/progress';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/reset-progress', async (c) => {
  const { userId } = context;
  if (!userId) {
    return c.json<UiResponse>({ showToast: 'You must be logged in' }, 400);
  }

  try {
    const day = await resetTodayProgress(userId);
    return c.json<UiResponse>(
      {
        showToast: {
          text: `Shrink progress for ${day} reset. Reopen the post to start fresh.`,
          appearance: 'success',
        },
      },
      200
    );
  } catch (error) {
    console.error(`Error resetting progress: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to reset progress' }, 400);
  }
});

menu.post('/example-form', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'exampleForm',
        form: {
          title: 'Example form',
          fields: [{ name: 'message', label: 'Message', type: 'string' }],
        },
      },
    },
    200
  );
});
