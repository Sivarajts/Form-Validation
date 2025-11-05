(function(){

    const form = document.getElementById("regform");
    const searchInput = document.getElementById("SearchInput");
    const searchButton = document.getElementById('Search');
    const resultList = document.getElementById('resultsList');

    // validation functions
    function showError(input, message) {
        input.classList.remove('is-valid');
        input.classList.add('is-invalid');
        // prefer immediate sibling, fallback to find .invalid-feedback inside parent
        let feedbackDiv = input.nextElementSibling;
        if (!feedbackDiv || !feedbackDiv.classList || !feedbackDiv.classList.contains('invalid-feedback')) {
            feedbackDiv = input.parentElement ? input.parentElement.querySelector('.invalid-feedback') : null;
        }
        if (feedbackDiv) {
            feedbackDiv.textContent = message;
        }
    }
    
    function clearError(input) {
        input.classList.remove('is-invalid');
        input.classList.add('is-valid');
    }
    
    // Validation function
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    }

    function validatePhone(phone) {
        return /^[6789]\d{9}$/.test(phone);
    }
    
    function validateDOB(dob) {
        const selectedDate = new Date(dob);
        const minDate = new Date('1947-08-15');
        const maxDate = new Date('2010-08-15');
        return selectedDate >= minDate && selectedDate <= maxDate;
    }

    // password checks 
    function getPasswordIssues(password = '') {
        const issues = [];
        if (password.length < 8 || password.length > 15) {
            issues.push('length 8-15 chars');
        }
        if (!/[a-z]/.test(password)) {
            issues.push('a lowercase letter');
        }
        if (!/[A-Z]/.test(password)) {
            issues.push('an uppercase letter');
        }
        if (!/\d/.test(password)) {
            issues.push('a number');
        }
        if (!/[!@#$%^&*]/.test(password)) {
            issues.push('a special character (!@#$%^&*)');
        }
        return issues;
    }

    // boolean validator uses getPasswordIssues
    function validatePassword(password) {
        return getPasswordIssues(password).length === 0;
    }
    
    function validatePAN(pan) {
        return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
    }

    function validatePhoto(file) {
        if (!file) return false;
        const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
        return file.size <= 2 * 1024 * 1024 && validTypes.includes(file.type);
    }

    // Username uniqueness validation
    function isUsernameUnique(username) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        return !users.some(user => user.Username.toLowerCase() === username.toLowerCase());
    }

    // Real-time validation event listeners
    const validators = {
        "Name": (value) => value.trim().length > 0,
        "Email": validateEmail,
        "ContactNo": validatePhone,
        "DOB": validateDOB,
        "Gender": (value) => value !== "",
        "Education": (value) => value !== "",
        "Username": (value) => {
            const trimmed = value.trim();
            return trimmed.length > 0 && isUsernameUnique(trimmed);
        },
        "Password": validatePassword,
        "PANNo": validatePAN,
        "Photo": (files) => files.length > 0 && validatePhoto(files[0])
    };

    const errorMessages = {
        "Name": "Please enter your name",
        "Email": "Please enter a valid email address",
        "ContactNo": "Phone must be 10 digits starting with 6,7,8,9",
        "DOB": "Date must be between 1947-08-15 and 2010-08-15",
        "Gender": "Please select your gender",
        "Education": "Please select your education",
        "Username": "Username is either empty or already taken",
        "Password": "Password must have upper, lower, number, special char",
        "PANNo": "Invalid PAN format (ABCDE1234F)",
        "Photo": "Please select an image under 2MB"
    };

    // Add validation listeners to all form inputs
    Object.keys(validators).forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) {
            const eventType = input.type === 'file' ? 'change' : 'input';
            input.addEventListener(eventType, function() {
                const value = input.type === 'file' ? input.files : input.value;
                if (validators[inputId](value)) {
                    clearError(input);
                } else {
                    showError(input, errorMessages[inputId]);
                }
            });
        }
    });

    // Form submit handler
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        let isValid = true;

        // Validate all fields
        Object.keys(validators).forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                const value = input.type === 'file' ? input.files : input.value;
                if (!validators[inputId](value)) {
                    showError(input, errorMessages[inputId]);
                    isValid = false;
                }
            }
        });

        if (isValid) {
            saveFormData(this);
        }
    });

    function saveFormData(form) {
        // Get the photo file
        const photoInput = document.getElementById("Photo");
        const photoFile = photoInput.files[0];

        if (photoFile) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const userData = {
                    Name: document.getElementById("Name").value,
                    Email: document.getElementById("Email").value,
                    ContactNo: document.getElementById("ContactNo").value,
                    DOB: document.getElementById("DOB").value,
                    Gender: document.getElementById("Gender").value,
                    Education: document.getElementById("Education").value,
                    Username: document.getElementById("Username").value,
                    Password: document.getElementById("Password").value,
                    PANNo: document.getElementById("PANNo").value.toUpperCase(),
                    Photo: e.target.result
                };

                const users = JSON.parse(localStorage.getItem('users') || '[]');
                users.push(userData);
                localStorage.setItem('users', JSON.stringify(users));
                
                form.reset();
                // Reset validation classes
                const inputs = form.querySelectorAll('input, select');
                inputs.forEach(input => {
                    input.classList.remove('is-valid', 'is-invalid');
                });
                alert('Registration successful!');
            };
            reader.readAsDataURL(photoFile);
        }
    }

    // Helper function to calculate days lived
    function calculateDaysLived(dateString) {
        const birthDate = new Date(dateString);
        const today = new Date();
        return Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
    }

    // Helper function to get photo size in MB
    function getPhotoSizeInMB(base64String) {
        const base64Length = base64String.length - (base64String.indexOf(',') + 1);
        const sizeInBytes = (base64Length * 3) / 4;
        return sizeInBytes / (1024 * 1024); // Convert to MB
    }

    // Search function (updated: supports both MB and KB queries like "2mb" or "200kb")
    function searchUsers() {
        try {
            const searchTerm = searchInput.value.trim().toLowerCase();
            const users = JSON.parse(localStorage.getItem('users') || '[]');

            console.log('Search term:', searchTerm);
            console.log('Available users:', users);

            if (!searchTerm) {
                resultList.innerHTML = '';
                return;
            }

            let results = [];

            // Size search (MB or KB)
            const sizeMatch = searchTerm.match(/^(\d+(?:\.\d+)?)\s*(kb|mb)$/i);
            if (sizeMatch) {
                const size = parseFloat(sizeMatch[1]);
                const unit = sizeMatch[2].toLowerCase();
                results = users.filter(user => {
                    const photoSize = getPhotoSizeInMB(user.Photo);
                    return unit === 'mb' ? 
                        photoSize <= size : 
                        (photoSize * 1024) <= size;
                });
            }
            // Days lived search
            else if (!isNaN(searchTerm) && /^\d+$/.test(searchTerm)) {
                const days = parseInt(searchTerm);
                results = users.filter(user => calculateDaysLived(user.DOB) <= days);
            }
            // Name search
            else {
                results = users.filter(user => 
                    user.Name && user.Name.toLowerCase().includes(searchTerm)
                );
            }

            console.log('Found results:', results);

            // Display results
            if (results.length === 0) {
                resultList.innerHTML = `
                    <div class="col-12 text-center">
                        <p class="text-muted">No results found for "${searchTerm}"</p>
                    </div>`;
            } else {
                resultList.innerHTML = results.map(user => `
                    <div class="col-md-4 mb-4">
                        <div class="card h-100">
                            <img src="${user.Photo}" 
                                 alt="Profile of ${user.Name}" 
                                 class="card-img-top" 
                                 style="height: 200px; object-fit: cover;">
                            <div class="card-body">
                                <h5 class="card-title text-center">${user.Name || '-'}</h5>
                                <ul class="list-group list-group-flush">
                                    <li class="list-group-item">Email: ${user.Email || '-'}</li>
                                    <li class="list-group-item">Contact: ${user.ContactNo || '-'}</li>
                                    <li class="list-group-item">DOB: ${user.DOB || '-'}</li>
                                    
                                    <li class="list-group-item">Gender: ${user.Gender || '-'}</li>
                                    <li class="list-group-item">Education: ${user.Education || '-'}</li>
                                    <li class="list-group-item">Username: ${user.Username || '-'}</li>
                                    <li class="list-group-item">PAN: ${user.PANNo ? (user.PANNo.substring(0, 4) + '*'.repeat(Math.max(0, user.PANNo.length - 4))) : '-'}</li>
                                    <li class="list-group-item">Photo Size: ${getPhotoSizeInMB(user.Photo).toFixed(2)} MB</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                `).join('');
            }

        } catch (error) {
            console.error('Search error:', error);
            resultList.innerHTML = `
                <div class="col-12 text-center">
                    <p class="text-danger">Search error: ${error.message}</p>
                </div>`;
        }
    }

    // Make sure search event listeners are properly attached
    searchButton.addEventListener('click', searchUsers);
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            searchUsers();
        }
    });

    // Add real-time username validation
    document.getElementById("Username")?.addEventListener('input', function() {
        const value = this.value.trim();
        if (!value) {
            showError(this, "Username is required");
        } else if (!isUsernameUnique(value)) {
            showError(this, "This username is already taken");
        } else {
            clearError(this);
        }
    });

    // Override/add specific real-time listener for Password to show detailed feedback
    document.getElementById("Password")?.addEventListener('input', function() {
        const issues = getPasswordIssues(this.value);
        if (issues.length === 0) {
            clearError(this);
        } else {
            showError(this, 'Password missing: ' + issues.join(', '));
        }
    });

    // Password visibility toggle icons (strings used by toggle button)
    const EYE_OPEN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8z"/><path d="M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';
    const EYE_SLASH_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M13.359 11.238a7.452 7.452 0 0 0 1.08-1.238s-3-5.5-8-5.5a7.516 7.516 0 0 0-3.89.99L1.146 1.354 0 2.5l1.768 1.768A7.467 7.467 0 0 0 0 8s3 5.5 8 5.5a7.48 7.48 0 0 0 4.5-1.6l2.352 2.352 1.146-1.146L13.359 11.238z"/><path d="M5.5 8a2.5 2.5 0 0 1 3.9-2.01l-3.4 3.4A2.484 2.484 0 0 1 5.5 8z"/></svg>';

    // toggle password button behaviour
    const toggleBtn = document.getElementById('togglePassword');
    if (toggleBtn) {
        // ensure initial icon (in case HTML changed)
        toggleBtn.innerHTML = EYE_OPEN_SVG;
        toggleBtn.addEventListener('click', function() {
            const pwd = document.getElementById('Password');
            if (!pwd) return;
            if (pwd.type === 'password') {
                pwd.type = 'text';
                this.innerHTML = EYE_SLASH_SVG;
                this.setAttribute('aria-label', 'Hide password');
            } else {
                pwd.type = 'password';
                this.innerHTML = EYE_OPEN_SVG;
                this.setAttribute('aria-label', 'Show password');
            }
            // keep focus style on input for accessibility
            pwd.focus();
        });
    }
})();