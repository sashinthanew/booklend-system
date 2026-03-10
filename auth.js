/**
 * XML-Based Book Lending System - Authentication Module
 * Handles user registration, login, session management
 * Imports: getXML, saveXML, getNextId, sanitizeInput, showToast from app.js
 */

// ============================================================================
// SESSION STORAGE KEY
// ============================================================================

/** @constant {string} SESSION_KEY - Key for storing current user in sessionStorage */
const SESSION_KEY = 'current_user';

// ============================================================================
// PASSWORD HASHING
// ============================================================================

/**
 * Hash password using SHA-256
 * Uses Web Crypto API (SubtleCrypto) for secure hashing
 * 
 * @async
 * @function hashPassword
 * @param {string} password - Plain text password to hash
 * @returns {Promise<string>} Hexadecimal string representation of hash
 * @throws {Error} If hashing fails or crypto API is unavailable
 */
async function hashPassword(password) {
  try {
    // Encode password as UTF-8
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    
    // Hash using SHA-256
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    
    // Convert ArrayBuffer to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(byte => byte.toString(16).padStart(2, '0')).join('');
    
    return hashHex;
  } catch (error) {
    throw new Error(`Password hashing failed: ${error.message}`);
  }
}

// ============================================================================
// USER REGISTRATION
// ============================================================================

/**
 * Register a new user in the system
 * Creates new user XML node with hashed password
 * 
 * @async
 * @function registerUser
 * @param {string} username - Desired username (will be sanitized)
 * @param {string} password - Plain text password
 * @returns {Promise<{success: boolean}>} Success status
 * @throws {Error} If username is taken, validation fails, or save fails
 */
async function registerUser(username, password) {
  try {
    // Sanitize inputs
    const cleanUsername = sanitizeInput(username);
    const cleanPassword = sanitizeInput(password);
    
    // Validate inputs
    if (!cleanUsername || cleanUsername.length < 3) {
      throw new Error('Username must be at least 3 characters long');
    }
    
    if (!cleanPassword || cleanPassword.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }
    
    // Get users XML
    const usersXML = getXML('users_xml');
    const users = usersXML.getElementsByTagName('user');
    
    // Check if username already exists (case-insensitive)
    for (let i = 0; i < users.length; i++) {
      const existingUsername = users[i].getElementsByTagName('username')[0].textContent;
      if (existingUsername.toLowerCase() === cleanUsername.toLowerCase()) {
        throw new Error('Username already taken');
      }
    }
    
    // Hash password
    const hashedPassword = await hashPassword(cleanPassword);
    
    // Get next user ID
    const nextId = getNextId(usersXML, 'user');
    
    // Create new user XML node
    const newUser = usersXML.createElement('user');
    newUser.setAttribute('id', nextId.toString());
    
    // Create username element
    const usernameElement = usersXML.createElement('username');
    usernameElement.textContent = cleanUsername;
    newUser.appendChild(usernameElement);
    
    // Create password element
    const passwordElement = usersXML.createElement('password');
    passwordElement.textContent = hashedPassword;
    newUser.appendChild(passwordElement);
    
    // Create empty borrowHistory element
    const borrowHistoryElement = usersXML.createElement('borrowHistory');
    newUser.appendChild(borrowHistoryElement);
    
    // Append to users root
    const usersRoot = usersXML.documentElement;
    usersRoot.appendChild(newUser);
    
    // Save XML
    saveXML('users_xml', usersXML);
    
    return { success: true };
  } catch (error) {
    throw error;
  }
}

// ============================================================================
// USER LOGIN
// ============================================================================

/**
 * Authenticate user and create session
 * Verifies credentials and stores session in sessionStorage
 * 
 * @async
 * @function loginUser
 * @param {string} username - Username to authenticate
 * @param {string} password - Plain text password
 * @returns {Promise<{success: boolean, userId: number, username: string}>} Login result
 * @throws {Error} If credentials are invalid or authentication fails
 */
async function loginUser(username, password) {
  try {
    // Sanitize inputs
    const cleanUsername = sanitizeInput(username);
    const cleanPassword = sanitizeInput(password);
    
    // Validate inputs
    if (!cleanUsername || !cleanPassword) {
      throw new Error('Invalid credentials');
    }
    
    // Get users XML
    const usersXML = getXML('users_xml');
    const users = usersXML.getElementsByTagName('user');
    
    // Find user by username (case-insensitive)
    let foundUser = null;
    let userId = null;
    let storedPasswordHash = null;
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const usernameElement = user.getElementsByTagName('username')[0];
      
      if (usernameElement && usernameElement.textContent.toLowerCase() === cleanUsername.toLowerCase()) {
        foundUser = user;
        userId = parseInt(user.getAttribute('id'), 10);
        
        const passwordElement = user.getElementsByTagName('password')[0];
        if (passwordElement) {
          storedPasswordHash = passwordElement.textContent;
        }
        break;
      }
    }
    
    // User not found
    if (!foundUser || !storedPasswordHash) {
      throw new Error('Invalid credentials');
    }
    
    // Hash input password
    const inputPasswordHash = await hashPassword(cleanPassword);
    
    // Compare hashes
    if (inputPasswordHash !== storedPasswordHash) {
      throw new Error('Invalid credentials');
    }
    
    // Get actual username from XML (preserve original case)
    const actualUsername = foundUser.getElementsByTagName('username')[0].textContent;
    
    // Create session object
    const sessionData = {
      userId: userId,
      username: actualUsername
    };
    
    // Store in sessionStorage
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    
    return {
      success: true,
      userId: userId,
      username: actualUsername
    };
  } catch (error) {
    throw error;
  }
}

// ============================================================================
// LOGOUT
// ============================================================================

/**
 * Log out current user and redirect to login page
 * Clears session data and navigates to login.html
 * 
 * @function logoutUser
 * @returns {void}
 */
function logoutUser() {
  // Remove session data
  sessionStorage.removeItem(SESSION_KEY);
  
  // Redirect to login page
  window.location.href = 'login.html';
}

// ============================================================================
// SESSION MANAGEMENT
// ============================================================================

/**
 * Get current user session from sessionStorage
 * 
 * @function getSession
 * @returns {{userId: number, username: string}|null} Session object or null if not logged in
 */
function getSession() {
  try {
    const sessionData = sessionStorage.getItem(SESSION_KEY);
    
    if (!sessionData) {
      return null;
    }
    
    const session = JSON.parse(sessionData);
    
    // Validate session structure
    if (session && typeof session.userId === 'number' && typeof session.username === 'string') {
      return session;
    }
    
    return null;
  } catch (error) {
    console.error('Error reading session:', error);
    return null;
  }
}

/**
 * Guard page against unauthorized access
 * Redirects to login page if no valid session exists
 * Should be called at the top of protected pages
 * 
 * @function guardPage
 * @returns {{userId: number, username: string}} Current session object
 */
function guardPage() {
  const session = getSession();
  
  if (!session) {
    // No valid session, redirect to login
    window.location.href = 'login.html';
    // Return empty object to prevent errors during redirect
    return { userId: 0, username: '' };
  }
  
  return session;
}
