# Data Structures & Algorithms Fundamentals

## 1. Introduction to Data Structures (ds-intro)

A data structure is a specialized format for organizing, processing, retrieving and storing data. There are several basic and advanced types of data structures, all designed to arrange data to suit a specific purpose. 

**Basic Programming Concepts:** 
Effective implementation of data structures requires strong control flow (if/else), loops for iteration, and foundational syntax understanding. These form the fundamental building blocks (BTL Application).

**Data Types:** 
At the hardware level, data is stored in primitives such as integers (int), floating-point numbers (float), characters (char), and booleans. Understanding how many bytes these consume is critical for memory management.

**Arrays:** 
An array is a linear data structure that collects elements of the same data type and stores them in contiguous memory locations. Because they are stored back-to-back in RAM, arrays allow for $O(1)$ random access time if the index is known. However, inserting or deleting elements requires shifting other elements, taking $O(n)$ time.

**Loops & Iteration:** 
Iterative logic construction is how we traverse data. `for` loops are generally used when the number of elements is known (like traversing an array), while `while` loops are used when traversing based on a dynamic condition (like reading nodes until reaching `NULL`).

---

## 2. Stacks & Queues (ds-stacks)

**Stacks (LIFO):**
A stack is a linear data structure that follows the Last-In, First-Out (LIFO) principle. Think of a stack of plates; you can only add or remove the top plate. 
*   **Push:** Adds an item to the stack. If the stack is full, it results in an Overflow condition.
*   **Pop:** Removes an item from the stack. The items are popped in the reversed order in which they are pushed. If the stack is empty, it results in an Underflow condition.
*   **Peek/Top:** Returns the top element of the stack.

**Queues (FIFO):**
A queue is a linear structure which follows a particular order in which the operations are performed. The order is First In First Out (FIFO). Think of a line of people waiting for a bus.
*   **Enqueue:** Adds an item to the queue.
*   **Dequeue:** Removes an item from the queue.

*Memory Implementation:* Both Stacks and Queues can be implemented statically using Arrays (where the size is fixed) or dynamically using Pointers/Linked Lists. Stacks heavily rely on Functions and the internal Call Stack mechanism for recursion.

---

## 3. Linked Lists (ds-linked)

A linked list is a linear data structure, in which the elements are not stored at contiguous memory locations. Instead, elements are linked using pointers.

**Pointers & Memory Addresses:**
A pointer is a variable that stores the memory address of another variable. Managing pointers requires dereferencing (accessing the value at that address) and careful assignment to avoid segmentation faults.

**Dynamic Memory Allocation:**
Unlike arrays which are usually allocated on the Stack during compile time, Linked Lists use Heap allocation (using `malloc` in C or `new` in object-oriented languages) to request memory dynamically during runtime.

**Structs (Custom Data Types):**
To create a Linked List node, we use a `struct` (or class) to bundle different data types together. A minimum Node requires a data field (e.g., an `int`) and a pointer field linking to the next Node in the sequence.

---

## 4. Trees (ds-trees)

A tree is a non-linear abstract data type that represents a hierarchical tree structure with a root value and subtrees of children with a parent node. 

**Tree Structure:**
Tree nodes are essentially linked list nodes with *multiple* pointers (usually `left` and `right` for Binary Trees) instead of just one `next` pointer.

**Recursion:**
Recursion is the primary method for tree traversal. Because a tree is a recursive data structure (every child node is the root of its own subtree), functions that call themselves (Base Case + Recursive Step) are by far the cleanest way to navigate, insert, and search within trees. 

*Traversal Types:* In-order (Left, Root, Right), Pre-order (Root, Left, Right), and Post-order (Left, Right, Root).

---

## 5. Graphs (ds-graphs)

A Graph is a non-linear data structure consisting of nodes and edges. The nodes are sometimes also referred to as vertices and the edges are lines or arcs that connect any two nodes in the graph. 

**Tree Traversal Generalization:**
Graph algorithms are generalizations of Tree algorithms. The critical difference is that graphs can contain *cycles* (loops). Therefore, graph traversal algorithms must keep track of "Visited" nodes to avoid infinite loops.

**BFS & DFS (Queues & Stacks):**
*   **Breadth-First Search (BFS):** Explores the graph level by level. It heavily relies on the **Queue** data structure to keep track of adjacent nodes to visit next.
*   **Depth-First Search (DFS):** Explores as far down a path as possible before backtracking. It heavily relies on the **Stack** data structure (often implicitly via recursion).

---

## 6. Searching Algorithms (ds-search)

Searching Algorithms are designed to check for an element or retrieve an element from any data structure where it is stored.

**Linear Search:**
Traverses the Array sequentially, checking every element until the target is found.
*   *Time Complexity:* $O(n)$

**Binary Search:**
An extremely efficient algorithm, but requires the Array dataset to already be *sorted*. It works by repeatedly dividing in half the portion of the list that could contain the item, until you've narrowed down the possible locations to just one.
*   *Time Complexity:* $O(\log n)$

**Algorithmic Step-by-Step Execution:**
Implementing binary search requires precise algorithm design, maintaining boundaries (`low` and `high` pointers), and preventing infinite loops or off-by-one errors during the iterative step divisions.
