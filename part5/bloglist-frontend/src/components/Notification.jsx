const Notification = ({ notification }) => {
  if (!notification || !notification.message) {
    return null
  }

  const style = {
    color: notification.type === 'error' ? '#b91c1c' : '#15803d',
    background: '#f3f4f6',
    fontSize: 20,
    borderStyle: 'solid',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  }

  return (
    <div style={style} className={notification.type}>
      {notification.message}
    </div>
  )
}

export default Notification