import { useState, useEffect, useRef } from 'react'
import Blog from './components/Blog'
import Notification from './components/Notification'
import blogService from './services/blogs'
import loginService from './services/login'
import BlogForm from './components/BlogForm'

const STORAGE_KEY = 'loggedBlogappUser'

const App = () => {
  const [blogs, setBlogs] = useState([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState(null)

  const [notification, setNotification] = useState(null)
  const timeoutRef = useRef(null)

  useEffect(() => {
    blogService.getAll().then(blogs =>
      setBlogs(blogs)
    )
  }, [])

  useEffect(() => {
    const loggedUserJSON = window.localStorage.getItem(STORAGE_KEY)
    if (loggedUserJSON) {
      const user = JSON.parse(loggedUserJSON)
      setUser(user)
      blogService.setToken(user.token)
    }
  }, [])

  const notify = (message, type = 'success') => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setNotification({ message, type })
    timeoutRef.current = setTimeout(() => {
      setNotification(null)
    }, 5000)
  }

  const handleLogin = async (event) => {
    event.preventDefault()

    try {
      const user = await loginService.login({
        username,
        password,
      })

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
      blogService.setToken(user.token)
      setUser(user)
      setUsername('')
      setPassword('')
      notify(`Welcome back, ${user.name}!`, 'success')
    } catch (exception) {
      notify('wrong username or password', 'error')
      console.error(exception)
    }
  }

  const handleLogout = () => {
    window.localStorage.removeItem(STORAGE_KEY)
    blogService.setToken(null)
    setUser(null)
    notify('Logged out successfully', 'success')
  }

  const addBlog = async (blogObject) => {
    try {
      const newBlog = await blogService.create(blogObject)
      setBlogs(blogs.concat(newBlog))
      notify(`a new blog ${newBlog.title} by ${newBlog.author} added`, 'success')
    } catch (exception) {
      const errorMsg = exception.response?.data?.error || 'Failed to add blog'
      notify(errorMsg, 'error')
    }
  }

  const updateBlog = async (blogToUpdate) => {
    const updatedPayload = {
      user: typeof blogToUpdate.user === 'object'
        ? blogToUpdate.user?.id
        : blogToUpdate.user,
      likes: (blogToUpdate.likes ?? 0) + 1,
      author: blogToUpdate.author,
      title: blogToUpdate.title,
      url: blogToUpdate.url,
    }

    try {
      const returnedBlog = await blogService.update(blogToUpdate.id, updatedPayload)
      setBlogs(prevBlogs =>
        prevBlogs.map(blog =>
          blog.id === blogToUpdate.id ? returnedBlog : blog
        )
      )
    } catch (exception) {
      const errorMsg = exception.response?.data?.error || 'Failed to update likes'
      notify(errorMsg, 'error')
    }
  }

  const deleteBlog = async (blogToDelete) => {
    const confirmed = window.confirm(
      `Remove blog ${blogToDelete.title} by ${blogToDelete.author}?`
    )
    if (!confirmed) {
      return
    }

    try {
      await blogService.remove(blogToDelete.id)
      setBlogs(prevBlogs =>
        prevBlogs.filter(blog => blog.id !== blogToDelete.id)
      )
      notify(`Removed blog ${blogToDelete.title}`, 'success')
    } catch (exception) {
      const errorMsg = exception.response?.data?.error || 'Failed to delete blog'
      notify(errorMsg, 'error')
    }
  }

  const loginForm = () => (
    <div>
      <h2>Log in to application</h2>
      <form onSubmit={handleLogin}>
        <div>
          username
          <input
            type="text"
            value={username}
            name="Username"
            onChange={({ target }) => setUsername(target.value)}
          />
        </div>
        <div>
          password
          <input
            type="password"
            value={password}
            name="Password"
            onChange={({ target }) => setPassword(target.value)}
          />
        </div>
        <button type="submit">login</button>
      </form>
    </div>
  )

  const blogList = () => {
    const sortedBlogs = [...blogs].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))

    return (
      <div>
        <h2>blogs</h2>
        <p>
          {user.name} logged in{' '}
          <button type="button" onClick={handleLogout}>logout</button>
        </p>
        <BlogForm createBlog={addBlog} />
        {sortedBlogs.map(blog => {
          const blogOwnerId = typeof blog.user === 'object' ? blog.user?.id : blog.user
          const canDelete = Boolean(user && blogOwnerId && blogOwnerId === user.id)

          return (
            <Blog
              key={blog.id}
              blog={blog}
              canDelete={canDelete}
              handleLike={() => updateBlog(blog)}
              handleDelete={() => deleteBlog(blog)}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div>
      <Notification notification={notification} />
      {user === null ? loginForm() : blogList()}
    </div>
  )
}

export default App