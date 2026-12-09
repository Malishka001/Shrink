import { reddit } from '@devvit/web/server';

export const createPost = async (title: string) => {
  return await reddit.submitCustomPost({
    title,
    textFallback: {
      text: 'Shrink is a daily word game. Open this post in the Reddit app or on reddit.com to play.',
    },
  });
};
