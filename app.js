const { createApp } = Vue;

createApp({
  data() {
    return {
      siteName: 'After School Classes',
      apiUrl: 'https://m00998234-after-school.onrender.com',
      lessons: [],              // filled from the back-end
      cart: [],                 // holds the _id of each lesson added (one per space)
      showCart: false,          // false = lessons page, true = cart page
      sortAttribute: 'topic',   // which field to sort by
      sortOrder: 'ascending',   // ascending or descending
      name: '',                 // checkout name
      phone: '',                // checkout phone
      orderMessage: ''          // confirmation message after checkout
    };
  },

  // Runs once when the app starts: GET all lessons from the back-end
  created() {
    this.loadLessons();
  },

  computed: {
    // Sorted copy of the lessons; recalculates whenever sortAttribute or sortOrder changes
    sortedLessons() {
      const attr = this.sortAttribute;
      const direction = this.sortOrder === 'ascending' ? 1 : -1;

      return [...this.lessons].sort((a, b) => {
        if (a[attr] > b[attr]) return 1 * direction;
        if (a[attr] < b[attr]) return -1 * direction;
        return 0;
      });
    },

    cartCount() {
      return this.cart.length;
    },

    cartTotal() {
      return this.cart.reduce((total, id) => total + this.getLesson(id).price, 0);
    },

    // Regular expressions: letters (and spaces) only for name, digits only for phone
    validName() {
      return /^[A-Za-z\s]+$/.test(this.name);
    },
    validPhone() {
      return /^[0-9]+$/.test(this.phone);
    },

    // Checkout is only enabled when the cart has items and both fields are valid
    canCheckout() {
      return this.cart.length > 0 && this.validName && this.validPhone;
    }
  },

  methods: {
    // GET all lessons (fetch with promises)
    loadLessons() {
      fetch(this.apiUrl + '/lessons')
        .then(response => response.json())
        .then(data => {
          this.lessons = data;
        })
        .catch(error => console.error('Error loading lessons:', error));
    },

    // Add one space of a lesson to the cart
    addToCart(lesson) {
      if (lesson.space > 0) {
        this.cart.push(lesson._id);
        lesson.space--;
        this.orderMessage = '';
      }
    },

    // Switch between lessons page and cart page
    toggleCart() {
      this.showCart = !this.showCart;
    },

    // Find a lesson object using its _id
    getLesson(id) {
      return this.lessons.find(lesson => lesson._id === id);
    },

    // Remove one item from the cart and give the space back to the lesson
    removeFromCart(index) {
      const lesson = this.getLesson(this.cart[index]);
      lesson.space++;
      this.cart.splice(index, 1);

      if (this.cart.length === 0 && !this.orderMessage) {
        this.showCart = false;
      }
    },

    // Checkout: POST the order, then PUT the new space for each lesson
    checkout() {
      // Unique lesson IDs in the cart (e.g. 3x Coding counts as one ID)
      const lessonIDs = [...new Set(this.cart)];

      const order = {
        name: this.name,
        phone: this.phone,
        lessonIDs: lessonIDs,
        spaces: this.cart.length
      };

      // 1. POST the new order
      fetch(this.apiUrl + '/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      })
        .then(response => response.json())
        .then(() => {
          // 2. PUT the updated space for every lesson in the order
          const updates = lessonIDs.map(id => {
            const lesson = this.getLesson(id);
            return fetch(this.apiUrl + '/lessons/' + id, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ space: lesson.space })
            });
          });
          return Promise.all(updates);
        })
        .then(() => {
          // 3. Show confirmation and reset the cart and form
          this.orderMessage = 'Thank you, ' + this.name + '! Your order has been submitted.';
          this.cart = [];
          this.name = '';
          this.phone = '';
        })
        .catch(error => {
          console.error('Checkout failed:', error);
          this.orderMessage = 'Sorry, something went wrong. Please try again.';
        });
    }
  }
}).mount('#app');