const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const api = supertest(app)
const Blog = require('../models/blog')


const initialBlogs = [
  {
    title: 'First blog post',
    author: 'Author One',
    url: 'http://example.com/one',
    likes: 5
  },
  {
    title: 'Second blog post',
    author: 'Author Two',
    url: 'http://example.com/two',
    likes: 12
  }
]

beforeEach(async () => {
  await Blog.deleteMany({})
  const blogObjects = initialBlogs.map(blog => new Blog(blog))
  const promiseArray = blogObjects.map(blog => blog.save())
  await Promise.all(promiseArray)
})

test('blogs are returned as json and correct amount is returned', async () => {
  const response = await api
    .get('/api/blogs')
    .expect(200)
    .expect('Content-Type', /application\/json/)


  expect(response.body).toHaveLength(initialBlogs.length)
})

test('a valid blog can be added via POST /api/blogs', async () => {
  const newBlog = {
    title: 'Third blog post',
    author: 'Author Three',
    url: 'http://example.com/three',
    likes: 8
  }

  const response = await api
    .post('/api/blogs')
    .send(newBlog)
    .expect(201)
    .expect('Content-Type', /application\/json/)

  const blogsAtEnd = await Blog.find({})
  expect(blogsAtEnd).toHaveLength(initialBlogs.length + 1)

  const titles = blogsAtEnd.map(blog => blog.title)
  expect(titles).toContain('Third blog post')

  const savedBlog = blogsAtEnd.find(blog => blog.title === 'Third blog post')
  expect(savedBlog.author).toBe(newBlog.author)
  expect(savedBlog.url).toBe(newBlog.url)
  expect(savedBlog.likes).toBe(newBlog.likes)
  expect(response.body.title).toBe(newBlog.title)
})

test('blog posts have an id property instead of _id', async () => {
  const response = await api.get('/api/blogs')

  expect(response.body).toHaveLength(initialBlogs.length)
  
  expect(response.body[0].id).toBeDefined()

  expect(response.body[0]._id).toBeUndefined()
})

test('missing likes property defaults to 0', async () => {
  const newBlog = {
    title: 'Canonical string reduction',
    author: 'Edsger W. Dijkstra',
    url: 'http://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD808.html',
  }

  const response = await api
    .post('/api/blogs')
    .send(newBlog)
    .expect(201)
    .expect('Content-Type', /application\/json/)

  expect(response.body.likes).toBe(0)
})

test('title or url properties are missing from the request data responds 400 Bad Request', async () => {
  const newBlog = {
    author: 'Guiltythree'
  }

  const response = await api
    .post('/api/blogs')
    .send(newBlog)
    .expect(400)
    .expect('Content-Type', /application\/json/)

  expect(response.status).toBe(400)
})

describe('DELETE /api/blogs/:id', () => {

  test('succeeds with status 204 if id is valid and exists', async () => {
    const blogsAtStart = await Blog.find({})
    const blogToDelete = blogsAtStart[0]

    await api
      .delete(`/api/blogs/${blogToDelete.id}`)
      .expect(204)

      const blogsAtEnd = await Blog.find({})
      expect(blogsAtEnd).toHaveLength(initialBlogs.length - 1)

      const ids = blogsAtEnd.map(b => b.id)
      expect(ids).not.toContain(blogToDelete.id)
  })

  test('fails with status code 404 if blog does not exist', async () => {
    const nonExistent = new Blog({
      title: 'Temp',
      author: 'Ghost',
      url: 'https://example.com/temp'
    })

    await nonExistent.save()
    await Blog.findByIdAndDelete(nonExistent.id)

    await api
      .delete(`/api/blogs/${nonExistent.id}`)
      .expect(404)

      const blogsAtEnd = await Blog.find({})
      expect(blogsAtEnd).toHaveLength(initialBlogs.length)
  })

  test('fails with status code 400 if id is malformatted', async () => {
    await api
      .delete('/api/blogs/invalid-id-123')
      .expect(400)

    const blogsAtEnd = await Blog.find({})
    expect(blogsAtEnd).toHaveLength(initialBlogs.length)
  })

})

describe('PUT /api/blog/:id', () => {
  test('succeeds with status 200 and updates likes when id is valid', async () => {
    const blogsAtStart = await Blog.find({})
    const blogToUpdate = blogsAtStart[0]

    const updatedPayLoad = {
      title: blogToUpdate.title,
      author: blogToUpdate.author,
      url: blogToUpdate.url,
      likes: blogToUpdate.likes + 10
    }

    const res = await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send(updatedPayLoad)
      .expect(200)
      .expect('Content-Type', /application\/json/)

      expect(res.body.likes).toBe(blogToUpdate.likes + 10)
      expect(res.body.id).toBe(blogToUpdate.id)

      const blogsAtEnd = await Blog.find({})
      const savedBlog = blogsAtEnd.find(b => b.id === blogToUpdate.id)
      expect(savedBlog.likes).toBe(blogToUpdate.likes + 10)
  })
})

afterAll(async () => {
  await mongoose.connection.close()
})
