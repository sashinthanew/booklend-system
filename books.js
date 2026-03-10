/**
 * XML-Based Book Lending System - Books Management Module
 * Handles book catalog, borrowing, returning, and UI rendering
 * Imports: getXML, saveXML, sanitizeInput, showToast from app.js
 * Imports: getSession from auth.js
 */

// ============================================================================
// BOOK DATA RETRIEVAL
// ============================================================================

/**
 * Get all books from the XML catalog
 * 
 * @function getAllBooks
 * @returns {Array<Object>} Array of book objects with properties:
 *   { id, title, author, category, publishedYear, available }
 */
function getAllBooks() {
  try {
    const booksXML = getXML('books_xml');
    const bookElements = booksXML.getElementsByTagName('book');
    const books = [];
    
    for (let i = 0; i < bookElements.length; i++) {
      const book = bookElements[i];
      const id = parseInt(book.getAttribute('id'), 10);
      
      const title = book.getElementsByTagName('title')[0]?.textContent || '';
      const author = book.getElementsByTagName('author')[0]?.textContent || '';
      const category = book.getElementsByTagName('category')[0]?.textContent || '';
      const publishedYear = book.getElementsByTagName('publishedYear')[0]?.textContent || '';
      const availableText = book.getElementsByTagName('available')[0]?.textContent || 'true';
      const available = availableText === 'true';
      
      books.push({
        id,
        title,
        author,
        category,
        publishedYear,
        available
      });
    }
    
    return books;
  } catch (error) {
    console.error('Error getting books:', error);
    showToast('Failed to load books', 'error');
    return [];
  }
}

/**
 * Get a specific book by ID
 * 
 * @function getBookById
 * @param {number|string} bookId - The book ID to search for
 * @returns {Object|null} Book object or null if not found
 */
function getBookById(bookId) {
  try {
    const allBooks = getAllBooks();
    const id = parseInt(bookId, 10);
    return allBooks.find(book => book.id === id) || null;
  } catch (error) {
    console.error('Error getting book by ID:', error);
    return null;
  }
}

// ============================================================================
// USER BORROW HISTORY
// ============================================================================

/**
 * Get borrow history for a specific user
 * 
 * @function getUserBorrows
 * @param {number|string} userId - The user ID to search for
 * @returns {Array<Object>} Array of borrow objects with properties:
 *   { bookId, borrowedOn, returned }
 */
function getUserBorrows(userId) {
  try {
    const usersXML = getXML('users_xml');
    const users = usersXML.getElementsByTagName('user');
    const id = parseInt(userId, 10);
    
    // Find the user
    let userElement = null;
    for (let i = 0; i < users.length; i++) {
      if (parseInt(users[i].getAttribute('id'), 10) === id) {
        userElement = users[i];
        break;
      }
    }
    
    if (!userElement) {
      return [];
    }
    
    // Get borrow history
    const borrowHistory = userElement.getElementsByTagName('borrowHistory')[0];
    if (!borrowHistory) {
      return [];
    }
    
    const borrows = borrowHistory.getElementsByTagName('borrow');
    const borrowArray = [];
    
    for (let i = 0; i < borrows.length; i++) {
      const borrow = borrows[i];
      const bookId = parseInt(borrow.getElementsByTagName('bookId')[0]?.textContent || '0', 10);
      const borrowedOn = borrow.getElementsByTagName('borrowedOn')[0]?.textContent || '';
      const returnedText = borrow.getElementsByTagName('returned')[0]?.textContent || 'false';
      const returned = returnedText === 'true';
      
      borrowArray.push({
        bookId,
        borrowedOn,
        returned
      });
    }
    
    return borrowArray;
  } catch (error) {
    console.error('Error getting user borrows:', error);
    return [];
  }
}

// ============================================================================
// BORROW & RETURN OPERATIONS
// ============================================================================

/**
 * Borrow a book for the current user
 * Updates both books.xml and users.xml
 * 
 * @async
 * @function borrowBook
 * @param {number|string} bookId - The ID of the book to borrow
 * @returns {Promise<boolean>} True if successful
 * @throws {Error} If book is not available or already borrowed by user
 */
async function borrowBook(bookId) {
  try {
    const session = getSession();
    if (!session) {
      showToast('Please log in to borrow books', 'error');
      return false;
    }
    
    const id = parseInt(bookId, 10);
    
    // Check if book exists and is available
    const book = getBookById(id);
    if (!book) {
      showToast('Book not found', 'error');
      return false;
    }
    
    if (!book.available) {
      showToast('This book is currently borrowed', 'error');
      return false;
    }
    
    // Check if user already has an active borrow for this book
    const userBorrows = getUserBorrows(session.userId);
    const activeBorrow = userBorrows.find(b => b.bookId === id && !b.returned);
    
    if (activeBorrow) {
      showToast('You have already borrowed this book', 'error');
      return false;
    }
    
    // Update books.xml - set available to false
    const booksXML = getXML('books_xml');
    const bookElements = booksXML.getElementsByTagName('book');
    
    for (let i = 0; i < bookElements.length; i++) {
      if (parseInt(bookElements[i].getAttribute('id'), 10) === id) {
        const availableElement = bookElements[i].getElementsByTagName('available')[0];
        if (availableElement) {
          availableElement.textContent = 'false';
        }
        break;
      }
    }
    
    saveXML('books_xml', booksXML);
    
    // Update users.xml - add borrow record
    const usersXML = getXML('users_xml');
    const users = usersXML.getElementsByTagName('user');
    
    for (let i = 0; i < users.length; i++) {
      if (parseInt(users[i].getAttribute('id'), 10) === session.userId) {
        const borrowHistory = users[i].getElementsByTagName('borrowHistory')[0];
        
        if (borrowHistory) {
          // Create new borrow element
          const borrowElement = usersXML.createElement('borrow');
          
          const bookIdElement = usersXML.createElement('bookId');
          bookIdElement.textContent = id.toString();
          borrowElement.appendChild(bookIdElement);
          
          const borrowedOnElement = usersXML.createElement('borrowedOn');
          borrowedOnElement.textContent = new Date().toISOString().split('T')[0];
          borrowElement.appendChild(borrowedOnElement);
          
          const returnedElement = usersXML.createElement('returned');
          returnedElement.textContent = 'false';
          borrowElement.appendChild(returnedElement);
          
          borrowHistory.appendChild(borrowElement);
        }
        break;
      }
    }
    
    saveXML('users_xml', usersXML);
    
    showToast('Book borrowed successfully!', 'success');
    return true;
  } catch (error) {
    console.error('Error borrowing book:', error);
    showToast('Failed to borrow book', 'error');
    return false;
  }
}

/**
 * Return a previously borrowed book
 * Updates both books.xml and users.xml
 * 
 * @async
 * @function returnBook
 * @param {number|string} bookId - The ID of the book to return
 * @returns {Promise<boolean>} True if successful
 * @throws {Error} If book is not borrowed by user
 */
async function returnBook(bookId) {
  try {
    const session = getSession();
    if (!session) {
      showToast('Please log in to return books', 'error');
      return false;
    }
    
    const id = parseInt(bookId, 10);
    
    // Update books.xml - set available to true
    const booksXML = getXML('books_xml');
    const bookElements = booksXML.getElementsByTagName('book');
    
    for (let i = 0; i < bookElements.length; i++) {
      if (parseInt(bookElements[i].getAttribute('id'), 10) === id) {
        const availableElement = bookElements[i].getElementsByTagName('available')[0];
        if (availableElement) {
          availableElement.textContent = 'true';
        }
        break;
      }
    }
    
    saveXML('books_xml', booksXML);
    
    // Update users.xml - mark last active borrow as returned
    const usersXML = getXML('users_xml');
    const users = usersXML.getElementsByTagName('user');
    
    for (let i = 0; i < users.length; i++) {
      if (parseInt(users[i].getAttribute('id'), 10) === session.userId) {
        const borrowHistory = users[i].getElementsByTagName('borrowHistory')[0];
        
        if (borrowHistory) {
          const borrows = borrowHistory.getElementsByTagName('borrow');
          
          // Find the last active borrow for this book (iterate backwards)
          for (let j = borrows.length - 1; j >= 0; j--) {
            const borrow = borrows[j];
            const borrowBookId = parseInt(borrow.getElementsByTagName('bookId')[0]?.textContent || '0', 10);
            const returnedText = borrow.getElementsByTagName('returned')[0]?.textContent || 'false';
            
            if (borrowBookId === id && returnedText === 'false') {
              // Mark as returned
              const returnedElement = borrow.getElementsByTagName('returned')[0];
              if (returnedElement) {
                returnedElement.textContent = 'true';
              }
              break;
            }
          }
        }
        break;
      }
    }
    
    saveXML('users_xml', usersXML);
    
    showToast('Book returned successfully!', 'success');
    return true;
  } catch (error) {
    console.error('Error returning book:', error);
    showToast('Failed to return book', 'error');
    return false;
  }
}

// ============================================================================
// UI RENDERING - BOOK CARDS
// ============================================================================

/**
 * Render book cards in a container with animations
 * Creates interactive cards with borrow buttons
 * 
 * @function renderBookCards
 * @param {Array<Object>} books - Array of book objects to render
 * @param {string} containerId - ID of the container element
 * @returns {void}
 */
function renderBookCards(books, containerId) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container ${containerId} not found`);
    return;
  }
  
  // Clear container
  container.innerHTML = '';
  
  if (books.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #666; margin: 40px 0;">No books found</p>';
    return;
  }
  
  // Create cards for each book
  books.forEach((book, index) => {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.style.animationDelay = `${index * 0.05}s`;
    
    const categoryColors = {
      'IT': '#007bff',
      'Fiction': '#6f42c1',
      'Business': '#28a745'
    };
    
    const categoryColor = categoryColors[book.category] || '#6c757d';
    const availableBadgeColor = book.available ? '#28a745' : '#dc3545';
    const availableText = book.available ? 'Available' : 'Borrowed';
    
    card.innerHTML = `
      <div class="book-icon">📚</div>
      <h3 class="book-title">${book.title}</h3>
      <p class="book-author">by ${book.author}</p>
      <div class="book-meta">
        <span class="category-badge" style="background-color: ${categoryColor};">${book.category}</span>
        <span class="year-badge">${book.publishedYear}</span>
      </div>
      <div class="availability-badge" style="background-color: ${availableBadgeColor};">
        ${availableText}
      </div>
      <button 
        class="borrow-btn" 
        data-book-id="${book.id}"
        ${!book.available ? 'disabled' : ''}
        style="${!book.available ? 'background-color: #6c757d; cursor: not-allowed;' : ''}"
      >
        ${book.available ? 'Borrow' : 'Not Available'}
      </button>
    `;
    
    container.appendChild(card);
    
    // Attach event listener to borrow button
    if (book.available) {
      const borrowBtn = card.querySelector('.borrow-btn');
      borrowBtn.addEventListener('click', async () => {
        const success = await borrowBook(book.id);
        if (success) {
          // Refresh the display
          initBooksPage();
        }
      });
    }
  });
}

// ============================================================================
// UI RENDERING - BORROWED BOOKS
// ============================================================================

/**
 * Render currently borrowed books for the current user
 * Shows active borrows with return buttons
 * 
 * @function renderBorrowedBooks
 * @param {string} containerId - ID of the container element
 * @returns {void}
 */
function renderBorrowedBooks(containerId) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container ${containerId} not found`);
    return;
  }
  
  const session = getSession();
  if (!session) {
    container.innerHTML = '<p>Please log in to view borrowed books</p>';
    return;
  }
  
  // Get active borrows
  const allBorrows = getUserBorrows(session.userId);
  const activeBorrows = allBorrows.filter(b => !b.returned);
  
  // Clear container
  container.innerHTML = '';
  
  if (activeBorrows.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>📚 You haven't borrowed any books yet</p>
        <p style="color: #666; font-size: 14px;">Browse the catalog and borrow a book!</p>
      </div>
    `;
    return;
  }
  
  // Create list
  const list = document.createElement('div');
  list.className = 'borrowed-list';
  
  activeBorrows.forEach(borrow => {
    const book = getBookById(borrow.bookId);
    if (!book) return;
    
    const item = document.createElement('div');
    item.className = 'borrowed-item';
    
    const borrowDate = new Date(borrow.borrowedOn).toLocaleDateString();
    
    item.innerHTML = `
      <div class="borrowed-info">
        <h4>${book.title}</h4>
        <p class="borrowed-author">by ${book.author}</p>
        <p class="borrowed-date">Borrowed on: ${borrowDate}</p>
      </div>
      <button class="return-btn" data-book-id="${book.id}">Return Book</button>
    `;
    
    list.appendChild(item);
    
    // Attach return button handler
    const returnBtn = item.querySelector('.return-btn');
    returnBtn.addEventListener('click', async () => {
      const success = await returnBook(book.id);
      if (success) {
        // Refresh the display
        renderBorrowedBooks(containerId);
        renderHistory('history-container');
        // Refresh catalog if on that tab
        const catalogContainer = document.getElementById('catalog-container');
        if (catalogContainer) {
          const allBooks = getAllBooks();
          renderBookCards(allBooks, 'catalog-container');
        }
      }
    });
  });
  
  container.appendChild(list);
}

// ============================================================================
// UI RENDERING - BORROW HISTORY
// ============================================================================

/**
 * Render complete borrow history for the current user
 * Shows all borrows with status badges
 * 
 * @function renderHistory
 * @param {string} containerId - ID of the container element
 * @returns {void}
 */
function renderHistory(containerId) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container ${containerId} not found`);
    return;
  }
  
  const session = getSession();
  if (!session) {
    container.innerHTML = '<p>Please log in to view history</p>';
    return;
  }
  
  // Get all borrows
  const allBorrows = getUserBorrows(session.userId);
  
  // Clear container
  container.innerHTML = '';
  
  if (allBorrows.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>📖 No borrow history yet</p>
        <p style="color: #666; font-size: 14px;">Your borrowed books will appear here</p>
      </div>
    `;
    return;
  }
  
  // Create table
  const table = document.createElement('table');
  table.className = 'history-table';
  
  table.innerHTML = `
    <thead>
      <tr>
        <th>Title</th>
        <th>Author</th>
        <th>Borrowed On</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  
  const tbody = table.querySelector('tbody');
  
  // Sort by borrowed date (newest first)
  const sortedBorrows = [...allBorrows].reverse();
  
  sortedBorrows.forEach(borrow => {
    const book = getBookById(borrow.bookId);
    if (!book) return;
    
    const row = document.createElement('tr');
    
    const borrowDate = new Date(borrow.borrowedOn).toLocaleDateString();
    const statusBadge = borrow.returned
      ? '<span class="status-badge status-returned">Returned</span>'
      : '<span class="status-badge status-active">Active</span>';
    
    row.innerHTML = `
      <td>${book.title}</td>
      <td>${book.author}</td>
      <td>${borrowDate}</td>
      <td>${statusBadge}</td>
    `;
    
    tbody.appendChild(row);
  });
  
  container.appendChild(table);
}

// ============================================================================
// PAGE INITIALIZATION
// ============================================================================

/**
 * Initialize the books page
 * Sets up authentication, UI, and event handlers
 * 
 * @function initBooksPage
 * @returns {void}
 */
function initBooksPage() {
  // Guard page - require authentication
  const session = guardPage();
  if (!session || !session.userId) {
    return;
  }
  
  // Display username in navbar
  const usernameDisplay = document.getElementById('username-display');
  if (usernameDisplay) {
    usernameDisplay.textContent = session.username;
  }
  
  // Load and render all books
  const allBooks = getAllBooks();
  renderBookCards(allBooks, 'catalog-container');
  
  // Set up category filter
  const categoryButtons = document.querySelectorAll('.category-filter-btn');
  categoryButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active state
      categoryButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const category = btn.dataset.category;
      let filteredBooks;
      
      if (category === 'All') {
        filteredBooks = allBooks;
      } else {
        filteredBooks = allBooks.filter(book => book.category === category);
      }
      
      renderBookCards(filteredBooks, 'catalog-container');
    });
  });
  
  // Set up search functionality
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const searchTerm = sanitizeInput(e.target.value.toLowerCase());
      
      const filteredBooks = allBooks.filter(book => 
        book.title.toLowerCase().includes(searchTerm) ||
        book.author.toLowerCase().includes(searchTerm)
      );
      
      renderBookCards(filteredBooks, 'catalog-container');
    });
  }
  
  // Set up tab system
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      
      // Update active states
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === `${targetTab}-tab`) {
          content.classList.add('active');
        }
      });
      
      // Load data for the selected tab
      if (targetTab === 'borrowed') {
        renderBorrowedBooks('borrowed-container');
      } else if (targetTab === 'history') {
        renderHistory('history-container');
      }
    });
  });
  
  // Initial render for other tabs
  renderBorrowedBooks('borrowed-container');
  renderHistory('history-container');
  
  // Set up logout button
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logoutUser();
    });
  }
}

// ============================================================================
// AUTO-INITIALIZATION
// ============================================================================

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initBooksPage);
