
// Helper for getting links
export const getLinkForReference = (referenceText) => {
    const map = {
        "MDN: Control Flow": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling",
        "W3Schools: C++ Syntax": "https://www.w3schools.com/cpp/cpp_syntax.asp",
        "GeeksForGeeks: C Data Types": "https://www.geeksforgeeks.org/data-types-in-c/",
        "Java Docs: Primitives": "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html",
        "Wikipedia: Array Data Structure": "https://en.wikipedia.org/wiki/Array_data_structure",
        "MDN: JavaScript Arrays": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
        "MDN: Loops and iteration": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Loops_and_iteration",
        "C++ Reference: Iteration": "https://en.cppreference.com/w/cpp/language/for",
        "GeeksForGeeks: Stack using Arrays": "https://www.geeksforgeeks.org/stack-data-structure-introduction-program/",
        "Clean Code (Robert Martin)": "https://www.amazon.com/Clean-Code-Handbook-Software-Craftsmanship/dp/0132350882",
        "MDN: Functions": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions",
        "Wikipedia: Reverse Polish Notation": "https://en.wikipedia.org/wiki/Reverse_Polish_notation",
        "Wikipedia: Abstract Data Type": "https://en.wikipedia.org/wiki/Abstract_data_type",
        "Cplusplus.com: Pointers": "https://cplusplus.com/doc/tutorial/pointers/",
        "YouTube: MyCodeSchool Pointers": "https://www.youtube.com/watch?v=h-HBPuGEhrA",
        "GeeksForGeeks: Dynamic Memory Allocation": "https://www.geeksforgeeks.org/dynamic-memory-allocation-in-c-using-malloc-calloc-free-and-realloc/",
        "C Programming: Structs": "https://www.geeksforgeeks.org/structures-c/",
        "Computer Systems: A Programmer's Perspective": "https://csapp.cs.cmu.edu/",
        "GeeksForGeeks: Binary Tree Data Structure": "https://www.geeksforgeeks.org/binary-tree-data-structure/",
        "MIT OCW: Recursion": "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/resources/lecture-4-decomposition-abstraction-and-functions/",
        "Wikipedia: Depth-first search": "https://en.wikipedia.org/wiki/Depth-first_search",
        "Khan Academy: Binary Search": "https://www.khanacademy.org/computing/computer-science/algorithms/binary-search/a/binary-search",
        "Wikipedia: Tree Traversal": "https://en.wikipedia.org/wiki/Tree_traversal",
        "VisualAlgo: DFS & BFS": "https://visualgo.net/en/dfsbfs",
        "Wolfram MathWorld: Adjacency Matrix": "https://mathworld.wolfram.com/AdjacencyMatrix.html",
        "GeeksForGeeks: Graph Recursion": "https://www.geeksforgeeks.org/introduction-to-recursion-data-structure-and-algorithm-tutorials/",
        "MDN: Arrays": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
        "Wikipedia: Algorithm": "https://en.wikipedia.org/wiki/Algorithm",
        "Khan Academy: Modular Arithmetic": "https://www.khanacademy.org/computing/computer-science/cryptography/modarithmetic/a/what-is-modular-arithmetic",
        "Brilliant: Logic": "https://brilliant.org/wiki/logic/",
    };
    return map[referenceText] || "#";
};
