import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Blog } from '../src/models/Blog.js';
import { Comment } from '../src/models/Comment.js';
import { User } from '../src/models/User.js';
import { removeUploadedImage } from '../src/middlewares/upload.js';

let mongo;
const uploadedImages = new Set();

const register = async (name, email) => {
  const response = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return response.body.data.token;
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('Blog API', () => {
  before(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDB(mongo.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
    for (const image of uploadedImages) await removeUploadedImage(image);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Blog.deleteMany({}),
      Comment.deleteMany({}),
    ]);
  });

  it('registers, logs in and rejects bad credentials', async () => {
    await register('Alice', 'alice@example.com');

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.data.token);

    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    });
    assert.equal(bad.status, 401);

    const invalid = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.details);
  });

  it('creates a blog with an image and reads it back by slug', async () => {
    const token = await register('Alice', 'alice@example.com');

    const created = await request(app)
      .post('/api/v1/blogs')
      .set(auth(token))
      .field('title', 'My First Blog Post')
      .field('content', 'This is the real content of the blog post.')
      .field('tags', 'node,react')
      .attach('coverImage', Buffer.from('fake-image-bytes'), {
        filename: 'cover.png',
        contentType: 'image/png',
      });

    assert.equal(created.status, 201, JSON.stringify(created.body));
    const blog = created.body.data.blog;
    assert.ok(blog.slug.startsWith('my-first-blog-post'));
    assert.ok(blog.coverImage.startsWith('/uploads/'));
    uploadedImages.add(blog.coverImage);

    const fetched = await request(app).get(`/api/v1/blogs/${blog.slug}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.data.blog.title, 'My First Blog Post');
    assert.equal(fetched.body.data.blog.views, 1);
    assert.deepEqual(fetched.body.data.blog.tags, ['node', 'react']);
  });

  it('supports like, bookmark, comment and ownership rules', async () => {
    const alice = await register('Alice', 'alice@example.com');
    const bob = await register('Bob', 'bob@example.com');

    const created = await request(app)
      .post('/api/v1/blogs')
      .set(auth(alice))
      .send({ title: 'A great read', content: 'Long enough blog content here.' });
    const blogId = created.body.data.blog.id;

    const liked = await request(app)
      .post(`/api/v1/blogs/${blogId}/like`)
      .set(auth(bob));
    assert.equal(liked.body.data.liked, true);
    assert.equal(liked.body.data.likeCount, 1);

    const unliked = await request(app)
      .post(`/api/v1/blogs/${blogId}/like`)
      .set(auth(bob));
    assert.equal(unliked.body.data.liked, false);
    assert.equal(unliked.body.data.likeCount, 0);

    const bookmarked = await request(app)
      .post(`/api/v1/blogs/${blogId}/bookmark`)
      .set(auth(bob));
    assert.equal(bookmarked.body.data.bookmarked, true);

    const bookmarks = await request(app)
      .get('/api/v1/users/me/bookmarks')
      .set(auth(bob));
    assert.equal(bookmarks.body.data.blogs.length, 1);
    assert.equal(bookmarks.body.data.blogs[0].isBookmarked, true);

    const commented = await request(app)
      .post(`/api/v1/blogs/${blogId}/comments`)
      .set(auth(bob))
      .send({ content: 'Nice article!' });
    assert.equal(commented.status, 201);
    const commentId = commented.body.data.comment.id;

    const comments = await request(app).get(`/api/v1/blogs/${blogId}/comments`);
    assert.equal(comments.body.data.comments.length, 1);
    assert.equal(comments.body.data.comments[0].content, 'Nice article!');

    const detail = await request(app).get(`/api/v1/blogs/${blogId}`).set(auth(bob));
    assert.equal(detail.body.data.blog.commentCount, 1);
    assert.ok(detail.body.data.blog.isBookmarked);

    const forbiddenEdit = await request(app)
      .patch(`/api/v1/blogs/${blogId}`)
      .set(auth(bob))
      .send({ title: 'Hijacked title' });
    assert.equal(forbiddenEdit.status, 403);

    const ownEdit = await request(app)
      .patch(`/api/v1/comments/${commentId}`)
      .set(auth(bob))
      .send({ content: 'Updated comment' });
    assert.equal(ownEdit.status, 200);

    const deleted = await request(app)
      .delete(`/api/v1/comments/${commentId}`)
      .set(auth(alice));
    assert.equal(deleted.status, 200);

    const afterDelete = await request(app).get(`/api/v1/blogs/${blogId}`);
    assert.equal(afterDelete.body.data.blog.commentCount, 0);

    const noToken = await request(app)
      .post(`/api/v1/blogs/${blogId}/like`);
    assert.equal(noToken.status, 401);
  });

  it('keeps unpublished blogs private to their author', async () => {
    const alice = await register('Alice', 'alice@example.com');
    const bob = await register('Bob', 'bob@example.com');
    const profile = await request(app).get('/api/v1/users/me').set(auth(alice));
    const aliceId = profile.body.data.user.id;

    const draft = await request(app)
      .post('/api/v1/blogs')
      .set(auth(alice))
      .send({
        title: 'A private draft',
        content: 'This draft is not published yet.',
        published: false,
      });
    const draftId = draft.body.data.blog.id;

    const asBob = await request(app).get(`/api/v1/blogs/${draftId}`).set(auth(bob));
    assert.equal(asBob.status, 404);

    const forced = await request(app)
      .get(`/api/v1/blogs?mine=true&author=${aliceId}`)
      .set(auth(bob));
    assert.equal(forced.body.data.blogs.length, 0);

    const asAlice = await request(app).get(`/api/v1/blogs/${draftId}`).set(auth(alice));
    assert.equal(asAlice.status, 200);
  });

  it('supports search, tags and pagination', async () => {
    const token = await register('Alice', 'alice@example.com');
    for (const title of ['Node guide', 'React guide', 'Other post']) {
      await request(app)
        .post('/api/v1/blogs')
        .set(auth(token))
        .send({ title, content: 'Content long enough to pass validation.' });
    }

    const search = await request(app).get('/api/v1/blogs?q=guide&limit=1');
    assert.equal(search.body.data.blogs.length, 1);
    assert.equal(search.body.data.meta.total, 2);

    const page2 = await request(app).get('/api/v1/blogs?page=2&limit=1');
    assert.equal(page2.body.data.blogs.length, 1);
    assert.equal(page2.body.data.meta.page, 2);
  });
});
