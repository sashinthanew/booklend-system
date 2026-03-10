/**
 * XML-Based Book Lending System - Core XML Utility Layer
 * All XML data is stored as strings in localStorage
 */

// ============================================================================
// SEED DATA
// ============================================================================

/**
 * @constant {string} BOOKS_SEED
 * @description Initial XML seed data for books catalog
 */
const BOOKS_SEED = `<?xml version="1.0" encoding="UTF-8"?>
<library>
  <book id="1">
    <title>Clean Code: A Handbook of Agile Software Craftsmanship</title>
    <author>Robert C. Martin</author>
    <category>IT</category>
    <publishedYear>2008</publishedYear>
    <available>true</available>
  </book>
  <book id="2">
    <title>The Pragmatic Programmer</title>
    <author>Andrew Hunt and David Thomas</author>
    <category>IT</category>
    <publishedYear>1999</publishedYear>
    <available>true</available>
  </book>
  <book id="3">
    <title>To Kill a Mockingbird</title>
    <author>Harper Lee</author>
    <category>Fiction</category>
    <publishedYear>1960</publishedYear>
    <available>true</available>
  </book>
  <book id="4">
    <title>1984</title>
    <author>George Orwell</author>
    <category>Fiction</category>
    <publishedYear>1949</publishedYear>
    <available>true</available>
  </book>
  <book id="5">
    <title>The Lean Startup</title>
    <author>Eric Ries</author>
    <category>Business</category>
    <publishedYear>2011</publishedYear>
    <available>true</available>
  </book>
  <book id="6">
    <title>Think and Grow Rich</title>
    <author>Napoleon Hill</author>
    <category>Business</category>
    <publishedYear>1937</publishedYear>
    <available>true</available>
  </book>
  <book id="7">
    <title>Design Patterns: Elements of Reusable Object-Oriented Software</title>
    <author>Gang of Four</author>
    <category>IT</category>
    <publishedYear>1994</publishedYear>
    <available>true</available>
  </book>
  <book id="8">
    <title>The Great Gatsby</title>
    <author>F. Scott Fitzgerald</author>
    <category>Fiction</category>
    <publishedYear>1925</publishedYear>
    <available>true</available>
  </book>
</library>`;

/**
 * @constant {string} USERS_SEED
 * @description Initial XML seed data for users (empty by default)
 */
const USERS_SEED = `<?xml version="1.0" encoding="UTF-8"?>
<users>
</users>`;

// ============================================================================
// CORE XML FUNCTIONS
// ============================================================================

/**
 * Initialize XML data in localStorage
 * Sets up books_xml and users_xml if they don't exist
 * Should be called on every page load
 * 
 * @function initXMLData
 * @returns {void}
 */
function initXMLData() {
  if (!localStorage.getItem('books_xml')) {
    localStorage.setItem('books_xml', BOOKS_SEED);
    console.log('Books XML initialized with seed data');
  }
  
  if (!localStorage.getItem('users_xml')) {
    localStorage.setItem('users_xml', USERS_SEED);
    console.log('Users XML initialized with seed data');
  }
}

/**
 * Retrieve and parse XML from localStorage
 * 
 * @function getXML
 * @param {string} key - The localStorage key ('books_xml' or 'users_xml')
 * @returns {XMLDocument} Parsed XML document
 * @throws {Error} If parsing fails or key doesn't exist
 */
function getXML(key) {
  const xmlString = localStorage.getItem(key);
  
  if (!xmlString) {
    throw new Error(`No XML data found for key: ${key}`);
  }
  
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  
  // Check for parsing errors
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error(`XML parsing error: ${parserError.textContent}`);
  }
  
  return xmlDoc;
}

/**
 * Serialize and save XMLDocument to localStorage
 * 
 * @function saveXML
 * @param {string} key - The localStorage key to save under
 * @param {XMLDocument} xmlDoc - The XML document to serialize and save
 * @returns {void}
 */
function saveXML(key, xmlDoc) {
  const serializer = new XMLSerializer();
  const xmlString = serializer.serializeToString(xmlDoc);
  localStorage.setItem(key, xmlString);
}

/**
 * Get the next available ID for a given element type
 * Finds the maximum existing ID and returns max + 1
 * 
 * @function getNextId
 * @param {XMLDocument} xmlDoc - The XML document to search
 * @param {string} tagName - The tag name to search for (e.g., 'book', 'user')
 * @returns {number} The next available ID (1 if no elements exist)
 */
function getNextId(xmlDoc, tagName) {
  const elements = xmlDoc.getElementsByTagName(tagName);
  
  if (elements.length === 0) {
    return 1;
  }
  
  let maxId = 0;
  for (let i = 0; i < elements.length; i++) {
    const id = parseInt(elements[i].getAttribute('id'), 10);
    if (id > maxId) {
      maxId = id;
    }
  }
  
  return maxId + 1;
}

/**
 * Sanitize user input by removing HTML tags and trimming whitespace
 * 
 * @function sanitizeInput
 * @param {string} str - The input string to sanitize
 * @returns {string} Cleaned string without HTML tags and extra whitespace
 */
function sanitizeInput(str) {
  if (typeof str !== 'string') {
    return '';
  }
  
  // Remove HTML tags using regex
  const cleaned = str.replace(/<[^>]*>/g, '');
  
  // Trim whitespace
  return cleaned.trim();
}

/**
 * Display a toast notification message
 * Creates a temporary notification that auto-dismisses after 3 seconds
 * 
 * @function showToast
 * @param {string} message - The message to display
 * @param {string} [type='success'] - Toast type: 'success', 'error', or 'info'
 * @returns {void}
 */
function showToast(message, type = 'success') {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  // Apply base styles
  toast.style.position = 'fixed';
  toast.style.top = '20px';
  toast.style.right = '20px';
  toast.style.padding = '15px 20px';
  toast.style.borderRadius = '8px';
  toast.style.color = '#fff';
  toast.style.fontWeight = 'bold';
  toast.style.fontSize = '14px';
  toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  toast.style.zIndex = '10000';
  toast.style.minWidth = '250px';
  toast.style.maxWidth = '400px';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(-20px)';
  toast.style.transition = 'all 0.3s ease';
  
  // Apply type-specific colors
  switch (type) {
    case 'success':
      toast.style.backgroundColor = '#28a745';
      break;
    case 'error':
      toast.style.backgroundColor = '#dc3545';
      break;
    case 'info':
      toast.style.backgroundColor = '#17a2b8';
      break;
    default:
      toast.style.backgroundColor = '#28a745';
  }
  
  // Append to body
  document.body.appendChild(toast);
  
  // Animate in
  setTimeout(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  }, 10);
  
  // Auto-remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';
    
    setTimeout(() => {
      if (toast.parentNode) {
        document.body.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Initialize XML data on load
initXMLData();
