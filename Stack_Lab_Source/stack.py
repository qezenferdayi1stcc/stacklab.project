class Stack:
    def __init__(self):
        self.items = []  # Start with an empty list.

    def push(self, item):
        self.items.append(item)  # Add an item at the top.

    def pop(self):
        if self.is_empty():
            raise IndexError("Stack is empty")
        return self.items.pop()  # Remove and return the top item.

    def peek(self):
        if self.is_empty():
            raise IndexError("Stack is empty")
        return self.items[-1]  # Read the top without removing it.

    def is_empty(self):
        return len(self.items) == 0


def brackets_match(expression):
    stack = Stack()
    pairs = {")": "(", "]": "[", "}": "{"}

    for char in expression:
        if char in "([{":
            stack.push(char)  # Remember an opening bracket.
        elif char in pairs:
            if stack.is_empty() or stack.peek() != pairs[char]:
                return False  # No matching opening bracket.
            stack.pop()  # A correct pair is complete.

    return stack.is_empty()  # No opening brackets may remain.


if __name__ == "__main__":
    stack = Stack()
    stack.push(10)
    stack.push(20)
    print("Peek:", stack.peek())
    print("Pop:", stack.pop())
    print("Remaining:", stack.items)

    for expression in ["{[()]}", "([)]", "((a+b)"]:
        print(expression, "->", brackets_match(expression))
