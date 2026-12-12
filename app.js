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
      sortOrder: 'ascending'    // ascending or descending
    };
  },

  // Runs once when the app starts: GET all lessons from the back-end
  created() {
    fetch(this.apiUrl + '/lessons')
      .then(response => response.json())
      .then(data => {
        this.lessons = data;
      })
      .catch(error => console.error('Error loading lessons:', error));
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

    // Number of items in the cart
    cartCount() {
      return this.cart.length;
    }
  },

  methods: {
    // Add one space of a lesson to the cart
    addToCart(lesson) {
      if (lesson.space > 0) {
        this.cart.push(lesson._id);
        lesson.space--;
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

      // If the cart is now empty, go back to the lessons page
      if (this.cart.length === 0) {
        this.showCart = false;
      }
    }
  }
}).mount('#app');