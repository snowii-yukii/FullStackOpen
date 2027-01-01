const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const api = supertest(app)
const Blog = require('../models/blog')
const bcrypt = require('bcryptjs')
const User = require('../models/user')
const helper = require('./test_helper')

let token = null

describe('GET/POST/DELETE/PUT /api/blogs', () => {
  beforeEach(async () => {
    await Blog.deleteMany({})
    await User.deleteMany({})
    const passwordHash = await bcrypt.hash('sekret', 10)
    const user = new User({ username: 'root', name: 'Superuser', passwordHash })
    await user.save()

    const loginResponse = await api
      .post('/api/login')
      .send({ username: 'root', password: 'sekret' })
      .expect(200)

    token = loginResponse.body.token

    const blogsWithUser = helper.initialBlogs.map((blog) => ({
      ...blog,
      user: user._id,
    }))
    await Blog.insertMany(blogsWithUser)
  })

  test('blogs are returned as json and correct amount is returned', async () => {
    const response = await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/)

    expect(response.body).toHaveLength(helper.initialBlogs.length)
  })

  test('a valid blog can be added via POST /api/blogs', async () => {
    const newBlog = {
      title: 'Third blog post',
      author: 'Author Three',
      url: 'http://example.com/three',
      likes: 8,
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const blogsAtEnd = await Blog.find({})
    expect(blogsAtEnd).toHaveLength(helper.initialBlogs.length + 1)

    const titles = blogsAtEnd.map((blog) => blog.title)
    expect(titles).toContain('Third blog post')

    const savedBlog = blogsAtEnd.find((blog) => blog.title === 'Third blog post')
    expect(savedBlog.author).toBe(newBlog.author)
    expect(savedBlog.url).toBe(newBlog.url)
    expect(savedBlog.likes).toBe(newBlog.likes)
    expect(response.body.title).toBe(newBlog.title)
  })

  test('fails with status code 401 Unauthorized if token is not provided', async () => {
    const newBlog = {
      title: 'Unauthorized blog post',
      author: 'Anonymous',
      url: 'http://example.com/unauth',
      likes: 2,
    }

    const response = await api
      .post('/api/blogs')
      .send(newBlog)
      .expect(401)
      .expect('Content-Type', /application\/json/)

    expect(response.body.error).toBeDefined()

    const blogsAtEnd = await Blog.find({})
    expect(blogsAtEnd).toHaveLength(helper.initialBlogs.length)
  })

  test('blog posts have an id property instead of _id', async () => {
    const response = await api.get('/api/blogs')

    expect(response.body).toHaveLength(helper.initialBlogs.length)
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
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    expect(response.body.likes).toBe(0)
  })

  test('title or url properties are missing from the request data responds 400 Bad Request', async () => {
    const newBlog = {
      author: 'Guiltythree',
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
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
        .set('Authorization', `Bearer ${token}`)
        .expect(204)

      const blogsAtEnd = await Blog.find({})
      expect(blogsAtEnd).toHaveLength(helper.initialBlogs.length - 1)

      const ids = blogsAtEnd.map((b) => b.id)
      expect(ids).not.toContain(blogToDelete.id)
    })

    test('fails with status code 404 if blog does not exist', async () => {
      const nonExistent = new Blog({
        title: 'Temp',
        author: 'Ghost',
        url: 'https://example.com/temp',
      })

      await nonExistent.save()
      await Blog.findByIdAndDelete(nonExistent.id)

      await api
        .delete(`/api/blogs/${nonExistent.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404)

      const blogsAtEnd = await Blog.find({})
      expect(blogsAtEnd).toHaveLength(helper.initialBlogs.length)
    })

    test('fails with status code 400 if id is malformatted', async () => {
      await api
        .delete('/api/blogs/invalid-id-123')
        .set('Authorization', `Bearer ${token}`)
        .expect(400)

      const blogsAtEnd = await Blog.find({})
      expect(blogsAtEnd).toHaveLength(helper.initialBlogs.length)
    })
  })

  describe('PUT /api/blogs/:id', () => {
    test('succeeds with status 200 and updates likes when id is valid', async () => {
      const blogsAtStart = await Blog.find({})
      const blogToUpdate = blogsAtStart[0]

      const updatedPayLoad = {
        title: blogToUpdate.title,
        author: blogToUpdate.author,
        url: blogToUpdate.url,
        likes: blogToUpdate.likes + 10,
      }

      const res = await api
        .put(`/api/blogs/${blogToUpdate.id}`)
        .send(updatedPayLoad)
        .expect(200)
        .expect('Content-Type', /application\/json/)

      expect(res.body.likes).toBe(blogToUpdate.likes + 10)
      expect(res.body.id).toBe(blogToUpdate.id)

      const blogsAtEnd = await Blog.find({})
      const savedBlog = blogsAtEnd.find((b) => b.id === blogToUpdate.id)
      expect(savedBlog.likes).toBe(blogToUpdate.likes + 10)
    })
  })
})

describe('when there is initially one user in db', () => {
  beforeEach(async () => {
    await User.deleteMany({})
    const passwordHash = await bcrypt.hash('secret123', 10)
    const user = new User({
      username: 'root',
      name: 'Superuser',
      passwordHash,
    })
    await user.save()
  })

  test('creation succeeds with a fresh username', async () => {
    const usersAtStart = await helper.usersInDb()

    const newUser = {
      username: 'mluukkai',
      name: 'Matti Luukkainen',
      password: 'secret123',
    }

    const res = await api
      .post('/api/users')
      .send(newUser)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length + 1)

    const usernames = usersAtEnd.map((u) => u.username)
    expect(usernames).toContain(newUser.username)
    expect(res.body.passwordHash).toBeUndefined()
  })

  test('fails with 400 if username is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const res = await api
      .post('/api/users')
      .send({ name: 'No Username', password: 'secret123' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    expect(res.body.error).toBeDefined()

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length)
  })

  test('fails with 400 if username is shorter than 3 characters', async () => {
    const usersAtStart = await helper.usersInDb()

    const res = await api
      .post('/api/users')
      .send({ username: 'ab', name: 'Short User', password: 'secret123' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    expect(res.body.error).toBeDefined()

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length)
  })

  test('fails with 400 if password is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const res = await api
      .post('/api/users')
      .send({ username: 'validuser', name: 'No Pass' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    expect(res.body.error).toBeDefined()

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length)
  })

  test('fails with 400 if password is shorter than 3 characters', async () => {
    const usersAtStart = await helper.usersInDb()

    const res = await api
      .post('/api/users')
      .send({ username: 'validuser', name: 'Short Pass', password: '12' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    expect(res.body.error).toBeDefined()

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length)
  })

  test('fails with 400 if username is not unique', async () => {
    const usersAtStart = await helper.usersInDb()

    const res = await api
      .post('/api/users')
      .send({ username: 'root', name: 'Duplicate', password: 'secret123' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    expect(res.body.error).toBeDefined()

    const usersAtEnd = await helper.usersInDb()
    expect(usersAtEnd).toHaveLength(usersAtStart.length)
  })
})

afterAll(async () => {
  await mongoose.connection.close()
})