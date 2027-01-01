const Blog = require('../models/blog')
const User = require('../models/user')

const blogsInDb = async () => {
  const blogs = await Blog.find({})
  return blogs.map(b => b.toJSON())
}

const usersInDb = async () => {
  const users = await User.find({})
  return users.map(u => u.toJSON())
}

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


module.exports = {
  blogsInDb,
  usersInDb,
  initialBlogs
}