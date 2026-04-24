document.addEventListener('DOMContentLoaded', () => {
    const foodForm = document.getElementById('food-form');
    const foodInput = document.getElementById('food-input');
    const messagesContainer = document.getElementById('messages');
    const sendBtn = document.getElementById('send-btn');
    const historyList = document.getElementById('history-list');

    // Load history on start
    fetchHistory();

    foodForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const food = foodInput.value.trim();
        if (!food) return;

        // Get user profile data
        const goal = document.getElementById('goal').value;
        const preference = document.getElementById('preference').value;
        const age = document.getElementById('age').value || 'Unknown';
        const weight = document.getElementById('weight').value || 'Unknown';
        
        // Get current local time
        const now = new Date();
        const timeString = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

        // Append user message
        appendMessage('user', food);
        foodInput.value = '';
        
        // Disable input while loading
        foodInput.disabled = true;
        sendBtn.disabled = true;

        // Append loading message
        const loadingId = appendLoading();

        try {
            const response = await fetch('/api/log', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    food: food,
                    goal: goal,
                    preference: preference,
                    age: age,
                    weight: weight,
                    time: timeString
                })
            });

            const data = await response.json();
            
            // Remove loading message
            document.getElementById(loadingId).remove();
            
            // Append AI response
            appendAIMessage(data);
            
            // Refresh history
            fetchHistory();
            
        } catch (error) {
            console.error('Error logging food:', error);
            document.getElementById(loadingId).remove();
            appendMessage('ai', 'Sorry, I encountered an error connecting to my servers. Please try again later.');
        } finally {
            foodInput.disabled = false;
            sendBtn.disabled = false;
            foodInput.focus();
        }
    });

    function appendMessage(sender, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;
        
        const avatarIcon = sender === 'ai' ? 'fa-robot' : 'fa-user';
        
        msgDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid ${avatarIcon}"></i></div>
            <div class="content">${text}</div>
        `;
        
        messagesContainer.appendChild(msgDiv);
        scrollToBottom();
    }
    
    function appendAIMessage(data) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ai-message`;
        
        let scoreColor = '#10b981'; // Green
        if (data.score < 5) scoreColor = '#ef4444'; // Red
        else if (data.score < 7) scoreColor = '#f59e0b'; // Yellow
        
        let alternativesHtml = '';
        if (data.alternatives && data.alternatives.length > 0) {
            const alts = data.alternatives.map(alt => `<li>${alt}</li>`).join('');
            alternativesHtml = `
                <div class="alternatives">
                    <strong>Healthier Swaps:</strong>
                    <ul>${alts}</ul>
                </div>
            `;
        }

        msgDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="content">
                <div>${data.response}</div>
                <div class="ai-response-details">
                    <div style="margin-bottom: 5px;">
                        <strong>Health Score:</strong> 
                        <span class="score-badge" style="background: ${scoreColor}">${data.score}/10</span>
                    </div>
                    ${alternativesHtml}
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(msgDiv);
        scrollToBottom();
    }

    function appendLoading() {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.id = id;
        msgDiv.className = `message ai-message`;
        
        msgDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="content">
                <span class="loading-dots">Analyzing your meal</span>
            </div>
        `;
        
        messagesContainer.appendChild(msgDiv);
        scrollToBottom();
        return id;
    }

    function scrollToBottom() {
        messagesContainer.parentElement.scrollTop = messagesContainer.parentElement.scrollHeight;
    }

    async function fetchHistory() {
        try {
            const response = await fetch('/api/history');
            const data = await response.json();
            
            if (data.history && data.history.length > 0) {
                historyList.innerHTML = '';
                // Reverse to show latest first
                const recentHistory = [...data.history].reverse().slice(0, 10);
                
                recentHistory.forEach(item => {
                    let scoreColor = '#10b981';
                    if (item.score < 5) scoreColor = '#ef4444';
                    else if (item.score < 7) scoreColor = '#f59e0b';
                    
                    const timeStr = new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                    
                    const el = document.createElement('div');
                    el.className = 'history-item';
                    el.innerHTML = `
                        <div class="food-name">${item.food}</div>
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="score-badge" style="background: ${scoreColor}">Score: ${item.score}/10</span>
                            <span style="font-size: 0.75rem; color: #6b7280;">${timeStr}</span>
                        </div>
                    `;
                    historyList.appendChild(el);
                });
            } else {
                historyList.innerHTML = '<p style="color: #6b7280; font-size: 0.85rem;">No meals logged yet.</p>';
            }
        } catch (e) {
            console.error('Error fetching history:', e);
        }
    }

    // --- Tab Logic ---
    const tabChat = document.getElementById('tab-chat');
    const tabMenu = document.getElementById('tab-menu');
    const viewChat = document.getElementById('view-chat');
    const viewMenu = document.getElementById('view-menu');

    tabChat.addEventListener('click', () => {
        tabChat.classList.add('active');
        tabMenu.classList.remove('active');
        viewChat.classList.add('active');
        viewMenu.classList.remove('active');
    });

    tabMenu.addEventListener('click', () => {
        tabMenu.classList.add('active');
        tabChat.classList.remove('active');
        viewMenu.classList.add('active');
        viewChat.classList.remove('active');
        renderMenu();
    });

    // --- Menu Logic ---
    const menuItems = [
        { name: "Grilled Chicken Salad", desc: "Fresh greens, cherry tomatoes, and grilled chicken breast.", calories: 350, price: "$12.99", icon: "fa-seedling", color: "#10b981" },
        { name: "Quinoa Power Bowl", desc: "Quinoa, roasted sweet potatoes, black beans, and avocado.", calories: 450, price: "$14.50", icon: "fa-bowl-food", color: "#f59e0b" },
        { name: "Vegan Black Bean Burger", desc: "Plant-based patty with lettuce, tomato, on a whole wheat bun.", calories: 400, price: "$11.99", icon: "fa-burger", color: "#ef4444" },
        { name: "Baked Salmon & Asparagus", desc: "Wild-caught salmon with a side of roasted asparagus.", calories: 500, price: "$18.00", icon: "fa-fish", color: "#3b82f6" },
        { name: "Berry Oatmeal Bowl", desc: "Steel-cut oats topped with mixed berries and honey.", calories: 300, price: "$8.50", icon: "fa-spoon", color: "#8b5cf6" },
        { name: "Green Detox Smoothie", desc: "Spinach, kale, apple, and ginger blended to perfection.", calories: 150, price: "$6.99", icon: "fa-glass-water", color: "#10b981" }
    ];

    function renderMenu() {
        const menuGrid = document.getElementById('menu-grid');
        if (menuGrid.innerHTML.trim() !== '') return; // Already rendered

        menuItems.forEach((item, index) => {
            const el = document.createElement('div');
            el.className = 'menu-item';
            el.innerHTML = `
                <div class="menu-img" style="color: ${item.color}; background: ${item.color}20;">
                    <i class="fa-solid ${item.icon}"></i>
                </div>
                <div class="menu-info">
                    <div class="menu-title">${item.name}</div>
                    <div class="menu-desc">${item.desc}</div>
                    <div class="menu-meta">
                        <span class="price">${item.price}</span>
                        <span class="calories"><i class="fa-solid fa-fire"></i> ${item.calories} kcal</span>
                    </div>
                    <button class="order-btn" onclick="orderFood('${item.name}')">
                        <i class="fa-solid fa-cart-shopping"></i> Order Now
                    </button>
                </div>
            `;
            menuGrid.appendChild(el);
        });
    }

    // Expose orderFood globally
    window.orderFood = function(itemName) {
        alert('Successfully placed an order for: ' + itemName + '!\n(This would normally integrate with a payment/delivery API)');
    };
});
