'use strict';
// All course content. Text uses: `code`, **bold**, *italic*, "- " bullet lines, "1. " numbered lines.
// Everything is done on the phone EXCEPT steps marked laptop: true (shown with a banner).
// Step types: learn {text, code?, laptop?} · mcq {q, code?, options, answer, why?} · recall {q, a, code?}
//             code {task, starter, check, hint, solution}
// Checks are Python run after the learner's code, in the same namespace, with:
//   _out (what was printed) · _code (their code) · _run(src) → printed text · _call(fn, *args) → (printed, returned)
// Review cards: recall "<lesson id>:r<n>", exercises ":c<n>", questions answered wrong ":m<n>" (numbered per kind).
// Never rename lesson ids or reorder steps of the same kind within a lesson.

const STAGES = [
  {
    id: 1,
    title: 'Coding basics',
    blurb: 'Read, write and fix simple Python. Python is the language most automation and AI work is written in.',
    project: 'Build a tool that pulls real company data (from a website or an API), scores each company, and saves a report to a file.',
    lessons: [
      // ---------------------------------------------------------------- 1
      {
        id: 's1-01', title: 'Your first program',
        real: "When Claude Code adds `print(...)` lines while fixing a bug, it's checking what the program sees at that moment.",
        steps: [
          { t: 'learn', text: "A **program** is a list of instructions. The computer does them one at a time, top to bottom.\n\n`print()` shows something on the screen. Text goes inside quotes.\n\nTap **Run**.", code: `print("Hello")\nprint("I'm learning to code")` },
          { t: 'learn', text: "Without quotes, Python thinks the word is the name of something, not text. Run this and see what happens.\n\nThat red message is an **error**. You'll learn to read them in lesson 11. For now: errors are normal, not a sign you're bad at this.", code: `print(Hello)` },
          { t: 'mcq', q: 'What does this show?', code: `print("2 + 2")`, options: ['4', '2 + 2', 'An error'], answer: 1, why: "It's in quotes, so it's text. Python shows it exactly as written." },
          { t: 'recall', q: 'What does `print()` do?', a: 'Shows whatever is inside the brackets on the screen.' },
          { t: 'recall', q: 'Why does text need quotes around it?', a: "So Python knows it's text, not the name of something." },
          { t: 'code', task: 'Make the program show `Hello, Busan` on the screen.', starter: `# Write your line below\n`,
            check: `assert "Hello, Busan" in _out, "The screen should show: Hello, Busan"`,
            hint: 'print("...") with your text inside the quotes.', solution: `print("Hello, Busan")` },
        ],
      },
      // ---------------------------------------------------------------- 2
      {
        id: 's1-02', title: 'Variables: named boxes',
        real: 'The top of most scripts Claude writes is variables: file names, settings, limits. Changing one there changes it everywhere.',
        steps: [
          { t: 'learn', text: "A **variable** is a name that holds a value, like a labelled box.\n\n`=` means *put this into that box*. It does not mean \"equals\" like in maths.", code: `city = "Busan"\nprint(city)` },
          { t: 'learn', text: 'You can replace what is in the box. Python always uses the latest value.', code: `nights = 3\nnights = 5\nprint(nights)` },
          { t: 'learn', text: 'Names cannot have spaces. Use underscores instead: `first_name`.\n\nCapitals matter: `City` and `city` are two different boxes.' },
          { t: 'mcq', q: 'What does this show?', code: `price = 40\nprice = 55\nprint(price)`, options: ['40', '55', '40 55'], answer: 1, why: 'The second line replaced 40 with 55.' },
          { t: 'mcq', q: 'Which name works?', options: ['first name', 'first_name', 'first-name'], answer: 1, why: 'Spaces and dashes break names. Underscores are fine.' },
          { t: 'recall', q: 'What does `=` do in Python?', a: 'Puts the value on the right into the name on the left.' },
          { t: 'recall', q: 'What happens if you set the same variable twice?', a: 'The second value replaces the first.' },
          { t: 'code', task: 'Make a variable called `name` holding your name (in quotes). Then print it.', starter: ``,
            check: `assert "name" in globals(), "Make a variable called name"\nassert isinstance(name, str), "name should hold text, in quotes"\nassert name in _out, "Print the variable: print(name)"`,
            hint: 'Two lines: name = "Jordan" then print(name)', solution: `name = "Jordan"\nprint(name)` },
        ],
      },
      // ---------------------------------------------------------------- 3
      {
        id: 's1-03', title: 'Text and numbers',
        real: 'Data from other apps often arrives as text even when it looks like a number. `"80"` won\'t do maths until you turn it into `int("80")`. This breaks automations all the time.',
        steps: [
          { t: 'learn', text: "Python has different kinds of value. The three you'll see most:\n- **Text** (called a *string*): `\"Busan\"`\n- **Whole numbers** (an *int*): `42`\n- **Decimals** (a *float*): `9.99`\n\n`\"5\"` in quotes is text, not a number." },
          { t: 'learn', text: '`+` adds numbers but joins text.', code: `print(5 + 5)\nprint("5" + "5")` },
          { t: 'learn', text: 'Maths signs: `+` add, `-` take away, `*` times, `/` divide.', code: `price = 80\nnights = 3\nprint(price * nights)` },
          { t: 'learn', text: 'To put a value inside text, use an **f-string**: an `f` before the quotes, and the name in curly brackets `{ }`.', code: `name = "Ana"\nnights = 3\nprint(f"{name} is staying {nights} nights")` },
          { t: 'learn', text: '`int()` turns text that looks like a number into a real number.', code: `nights = "4"\nprint(int(nights) * 2)` },
          { t: 'mcq', q: 'What does this show?', code: `print("3" + "4")`, options: ['7', '34', 'An error'], answer: 1, why: 'Both are text, so + joins them.' },
          { t: 'mcq', q: 'What does this show?', code: `print("Nights: " + 3)`, options: ['Nights: 3', 'An error'], answer: 1, why: 'You cannot join text and a number with +. An f-string does it: f"Nights: {3}"' },
          { t: 'recall', q: 'How do you put a variable inside text?', a: 'An f-string: f"Hello {name}"' },
          { t: 'recall', q: 'What is the difference between `5` and `"5"`?', a: '5 is a number you can do maths with. "5" is text.' },
          { t: 'code', task: 'A room costs 80 a night for 4 nights. Print exactly `Total: 320`.\n\nWork the total out with code, not by hand.', starter: `price = 80\nnights = 4\n`,
            check: `assert "Total: 320" in _out, "The screen should show exactly: Total: 320"\nassert "320" not in _code, "Work it out with price * nights, not by typing 320"`,
            hint: 'An f-string with the sum inside the curly brackets.', solution: `price = 80\nnights = 4\nprint(f"Total: {price * nights}")` },
        ],
      },
      // ---------------------------------------------------------------- 4
      {
        id: 's1-04', title: 'Making decisions',
        real: 'Every automation is full of ifs: if the lead is in the UK, send it to this person; if the email bounced, stop.',
        steps: [
          { t: 'learn', text: "`if` runs code only when something is true.\n\nThe `if` line ends with a colon `:`. The lines that belong to it are pushed in by 4 spaces. That push-in is called **indentation**. It's how Python knows what's inside the `if`.", code: `nights = 8\nif nights >= 7:\n    print("Weekly rate")\nprint("Done")` },
          { t: 'learn', text: '`else` covers everything else. `elif` (short for "else if") adds more checks in between. Python stops at the first one that is true.', code: `score = 65\nif score >= 80:\n    print("Hot lead")\nelif score >= 50:\n    print("Warm lead")\nelse:\n    print("Cold lead")` },
          { t: 'learn', text: "Comparisons:\n- `==` is the same as (two equals signs)\n- `!=` is not the same as\n- `>` bigger, `<` smaller\n- `>=` bigger or equal, `<=` smaller or equal\n\nEach comparison gives `True` or `False`, Python's yes and no.\n\nOne `=` puts a value in a box. Two `==` compares.", code: `print(5 > 3)\nprint("UK" == "uk")` },
          { t: 'learn', text: 'Join checks with `and` (both must be true) or `or` (either one is enough).', code: `country = "UK"\nemployees = 40\nif country == "UK" and employees < 200:\n    print("Good fit")` },
          { t: 'mcq', q: 'What does this show?', code: `x = 5\nif x > 10:\n    print("big")\nprint("end")`, options: ['big, then end', 'end', 'Nothing'], answer: 1, why: '5 is not bigger than 10, so the indented line is skipped. The last line is not indented, so it always runs.' },
          { t: 'recall', q: 'What is the difference between `=` and `==`?', a: '= puts a value into a name. == checks whether two things are the same.' },
          { t: 'recall', q: 'How does Python know which lines belong inside an `if`?', a: 'They are pushed in by 4 spaces (indentation) under a line ending in a colon.' },
          { t: 'recall', q: 'What do `and` and `or` do?', a: 'Join checks. and: both must be true. or: either one is enough.' },
          { t: 'code', task: 'If `nights` is 7 or more, print `Weekly rate`. Otherwise print `Nightly rate`.\n\nThe ⇥ key on the bar adds 4 spaces.', starter: `nights = 3\n`,
            check: `import re\nassert "if" in _code and "else" in _code, "Use if and else"\nassert "Nightly rate" in _out and "Weekly rate" not in _out, "With 3 nights it should print only: Nightly rate"\nalt = re.sub(r"nights\\s*=\\s*3", "nights = 9", _code, count=1)\no = _run(alt)\nassert "Weekly rate" in o and "Nightly rate" not in o, "With 9 nights it should print only: Weekly rate. Check your if line."`,
            hint: 'if nights >= 7: then an indented print. Then else: and another indented print.', solution: `nights = 3\nif nights >= 7:\n    print("Weekly rate")\nelse:\n    print("Nightly rate")` },
        ],
      },
      // ---------------------------------------------------------------- 5
      {
        id: 's1-05', title: 'Lists',
        real: 'Most data you handle is a list: rows from a sheet, emails in an inbox, results from a search.',
        steps: [
          { t: 'learn', text: 'A **list** holds several values in order, inside square brackets, separated by commas.', code: `cities = ["Busan", "Seoul", "Bangkok"]\nprint(cities)` },
          { t: 'learn', text: 'Each item has a position number. **Counting starts at 0**, so the first item is `[0]`.', code: `cities = ["Busan", "Seoul", "Bangkok"]\nprint(cities[0])\nprint(cities[2])` },
          { t: 'learn', text: '`len()` counts the items. `.append()` adds one to the end.', code: `cities = ["Busan", "Seoul"]\ncities.append("Tokyo")\nprint(len(cities))\nprint(cities)` },
          { t: 'mcq', q: 'What does this show?', code: `leads = ["Ana", "Ben", "Cho"]\nprint(leads[1])`, options: ['Ana', 'Ben', 'Cho'], answer: 1, why: 'Counting starts at 0. [0] is Ana, [1] is Ben.' },
          { t: 'recall', q: 'What position number is the first item in a list?', a: '0' },
          { t: 'recall', q: 'How do you count the items in a list?', a: 'len(the_list)' },
          { t: 'recall', q: 'How do you add an item to the end of a list?', a: 'the_list.append(item)' },
          { t: 'code', task: 'Make a list called `leads` with three names. Add a fourth with `.append()`. Then print how many names there are.', starter: ``,
            check: `assert "leads" in globals() and isinstance(leads, list), "Make a list called leads"\nassert len(leads) == 4, f"leads should end up with 4 names. It has {len(leads)}."\nassert "append" in _code, "Add the fourth with .append()"\nassert "4" in _out, "Print how many: print(len(leads))"`,
            hint: 'leads = ["Ana", "Ben", "Cho"], then leads.append("Dan"), then print(len(leads))', solution: `leads = ["Ana", "Ben", "Cho"]\nleads.append("Dan")\nprint(len(leads))` },
        ],
      },
      // ---------------------------------------------------------------- 6
      {
        id: 's1-06', title: 'Loops: do it for each one',
        real: '"Do this for every row" is half of automation. Claude\'s scripts loop over leads, files, pages and results.',
        steps: [
          { t: 'learn', text: 'A `for` loop runs the same lines once for each item in a list.\n\nRead it as: *for each name in leads, do this.*', code: `leads = ["Ana", "Ben", "Cho"]\nfor name in leads:\n    print(f"Email {name}")` },
          { t: 'learn', text: '`name` is a new variable. Each time round, it holds the next item. You choose the word.' },
          { t: 'learn', text: 'A common pattern: start a total at 0, then add to it each time round.', code: `prices = [80, 120, 95]\ntotal = 0\nfor price in prices:\n    total = total + price\nprint(total)` },
          { t: 'learn', text: "`while` repeats as long as something is true. If nothing ever makes it false, it runs forever. This app stops any code after 5 seconds, so you can't break anything.", code: `count = 0\nwhile count < 3:\n    print(count)\n    count = count + 1` },
          { t: 'mcq', q: 'What does this show?', code: `total = 0\nfor n in [2, 3, 4]:\n    total = total + n\nprint(total)`, options: ['4', '9', '234'], answer: 1, why: '0 + 2 + 3 + 4 = 9. The print is not indented, so it runs once, after the loop.' },
          { t: 'recall', q: 'What does a `for` loop do?', a: 'Runs the same lines once for each item in a list.' },
          { t: 'recall', q: 'In a running-total loop, what do you set the total to before the loop starts?', a: '0' },
          { t: 'code', task: 'Use a loop to add up `bookings`, then print the total.', starter: `bookings = [3, 5, 2, 7]\n`,
            check: `assert "for " in _code, "Use a for loop"\nassert "17" in _out, "The total should be 17"\nassert "17" not in _code, "Let the loop work it out rather than typing 17"`,
            hint: 'total = 0, then for b in bookings: and inside it total = total + b. Print after the loop (not indented).', solution: `bookings = [3, 5, 2, 7]\ntotal = 0\nfor b in bookings:\n    total = total + b\nprint(total)` },
        ],
      },
      // ---------------------------------------------------------------- 7
      {
        id: 's1-07', title: 'Functions: reusable steps',
        real: "Claude's code is mostly functions with clear names like `send_email` or `get_leads`. The names alone tell you most of what a file does.",
        steps: [
          { t: 'learn', text: "A **function** is a named set of steps you can reuse. You've used one already: `print()`.\n\nMake your own with `def`, a name, brackets and a colon. The steps inside are indented.", code: `def welcome():\n    print("Welcome to Busan")\n    print("Check-in is at 3pm")\n\nwelcome()\nwelcome()` },
          { t: 'learn', text: "Making a function doesn't run it. It runs only when you **call** it: its name followed by brackets." },
          { t: 'learn', text: 'Functions can take inputs. Put names inside the brackets. They work like variables inside the function.', code: `def welcome(name):\n    print(f"Welcome, {name}")\n\nwelcome("Ana")\nwelcome("Ben")` },
          { t: 'mcq', q: 'What shows on the screen?', code: `def hi():\n    print("hi")`, options: ['hi', 'Nothing'], answer: 1, why: 'The function is made but never called. hi() would run it.' },
          { t: 'recall', q: 'What does `def` do?', a: 'Makes a function: a named set of steps you can run later.' },
          { t: 'recall', q: 'How do you run a function called `send`?', a: 'send() — its name with brackets.' },
          { t: 'code', task: 'Write a function `greet(name)` that prints `Hi, ` followed by the name. Then call it with `"Ana"`.', starter: ``,
            check: `assert "greet" in globals() and callable(greet), "Make a function called greet"\no, _ = _call(greet, "Zed")\nassert "Hi, Zed" in o, "greet(\\"Zed\\") should print: Hi, Zed"\nassert "Hi, Ana" in _out, "Call it: greet(\\"Ana\\")"`,
            hint: 'def greet(name): then an indented print(f"Hi, {name}"). Then, not indented: greet("Ana")', solution: `def greet(name):\n    print(f"Hi, {name}")\n\ngreet("Ana")` },
        ],
      },
      // ---------------------------------------------------------------- 8
      {
        id: 's1-08', title: 'Return: handing a value back',
        real: 'When something breaks with an error mentioning `None`, look for a function that forgot to `return`.',
        steps: [
          { t: 'learn', text: '`print` only shows a value on the screen. `return` hands the value back, so the rest of the program can use it.', code: `def total(price, nights):\n    return price * nights\n\ncost = total(80, 3)\nprint(cost + 20)` },
          { t: 'learn', text: "When a function reaches `return`, it stops there.\n\nA function with no `return` hands back `None`, Python's word for *nothing*.", code: `def shout(word):\n    print(word.upper())\n\nresult = shout("hi")\nprint(result)` },
          { t: 'mcq', q: 'You need a function\'s result to do more maths with. Should it print or return?', options: ['print', 'return'], answer: 1, why: 'print only shows it. return gives it back so you can use it.' },
          { t: 'recall', q: 'What is the difference between `print` and `return`?', a: 'print shows a value on screen. return hands it back to the code that called the function.' },
          { t: 'recall', q: 'What is `None`?', a: 'Python\'s value for nothing. A function without return gives it back.' },
          { t: 'code', task: 'Write `weekly(price)` that **returns** the price times 7. Don\'t print inside it.', starter: ``,
            check: `assert "weekly" in globals() and callable(weekly), "Make a function called weekly"\no, r = _call(weekly, 10)\nassert r is not None, "weekly gave back None. Did you return, not print?"\nassert r == 70, f"weekly(10) should return 70. Yours returned {r!r}."`,
            hint: 'def weekly(price): then an indented return price * 7', solution: `def weekly(price):\n    return price * 7` },
        ],
      },
      // ---------------------------------------------------------------- 9
      {
        id: 's1-09', title: 'Dictionaries: labelled information',
        real: 'Every webhook, every API reply, every record HubSpot or Clay sends you is a dictionary.',
        steps: [
          { t: 'learn', text: 'A **dictionary** holds labelled information. Each value has a label, called a **key**. It uses curly brackets.', code: `lead = {\n    "name": "Ana",\n    "company": "Acme",\n    "score": 82\n}\nprint(lead["company"])` },
          { t: 'learn', text: 'Get a value with its key in square brackets. Add or change one the same way.', code: `lead = {"name": "Ana", "score": 82}\nlead["score"] = 90\nlead["email"] = "ana@acme.com"\nprint(lead)` },
          { t: 'learn', text: "If the key isn't there, you get a **KeyError**. `.get()` is safer: it gives `None` instead of crashing.", code: `lead = {"name": "Ana"}\nprint(lead.get("phone"))` },
          { t: 'learn', text: 'This is the shape of almost all data sent between apps. Written down, it\'s called **JSON**. When Claude says "the API returns JSON", it means data like this.' },
          { t: 'mcq', q: 'What does this show?', code: `deal = {"stage": "won", "value": 500}\nprint(deal["value"])`, options: ['won', '500', 'value'], answer: 1 },
          { t: 'recall', q: 'What is a dictionary?', a: 'Labelled information: each value has a key (label). Curly brackets.' },
          { t: 'recall', q: 'What does `.get()` do differently from square brackets?', a: 'Gives None if the key is missing, instead of crashing with a KeyError.' },
          { t: 'recall', q: 'What is JSON?', a: 'Dictionary-shaped data, written as text so apps can send it to each other.' },
          { t: 'code', task: 'Print the lead\'s email. Then add `"status": "contacted"` to the dictionary.', starter: `lead = {"name": "Ben", "email": "ben@shop.co"}\n`,
            check: `assert "ben@shop.co" in _out, "Print the email: print(lead[\\"email\\"])"\nassert lead.get("status") == "contacted", "Add the status: lead[\\"status\\"] = \\"contacted\\""`,
            hint: 'print(lead["email"]) then lead["status"] = "contacted"', solution: `lead = {"name": "Ben", "email": "ben@shop.co"}\nprint(lead["email"])\nlead["status"] = "contacted"` },
        ],
      },
      // ---------------------------------------------------------------- 10
      {
        id: 's1-10', title: 'Tables of data',
        real: 'This loop-and-if is what a filter step in Clay, Zapier or a spreadsheet does underneath.',
        steps: [
          { t: 'learn', text: "Put dictionaries in a list and you have a table, like a spreadsheet. Each dictionary is a row. Each key is a column.", code: `leads = [\n    {"name": "Ana", "score": 82},\n    {"name": "Ben", "score": 45},\n    {"name": "Cho", "score": 71},\n]\nprint(leads[0]["name"])` },
          { t: 'learn', text: 'Loop over the rows and check each one. This is how you filter.', code: `leads = [\n    {"name": "Ana", "score": 82},\n    {"name": "Ben", "score": 45},\n    {"name": "Cho", "score": 71},\n]\nfor lead in leads:\n    if lead["score"] >= 70:\n        print(lead["name"])` },
          { t: 'learn', text: 'Or collect the matches into a new list.', code: `leads = [\n    {"name": "Ana", "score": 82},\n    {"name": "Ben", "score": 45},\n    {"name": "Cho", "score": 71},\n]\nhot = []\nfor lead in leads:\n    if lead["score"] >= 70:\n        hot.append(lead["name"])\nprint(hot)` },
          { t: 'mcq', q: 'What does this show?', code: `leads = [\n    {"name": "Ana", "score": 82},\n    {"name": "Ben", "score": 45},\n    {"name": "Cho", "score": 71},\n]\nprint(leads[2]["name"])`, options: ['Ana', 'Ben', 'Cho'], answer: 2, why: '[2] is the third row (counting from 0), then ["name"] picks its name.' },
          { t: 'recall', q: 'In a list of dictionaries, what is each dictionary in spreadsheet terms?', a: 'A row. Each key is a column.' },
          { t: 'recall', q: 'How do you filter a list of dictionaries?', a: 'Loop over it, and use an if to pick the rows you want.' },
          { t: 'code', task: 'Print the name of every company in the UK, and no others.', starter: `companies = [\n    {"name": "Northwind", "country": "UK"},\n    {"name": "Kumo", "country": "Japan"},\n    {"name": "Brightside", "country": "UK"},\n    {"name": "Lago", "country": "Italy"},\n]\n`,
            check: `assert "for " in _code, "Use a loop"\nassert "Northwind" in _out and "Brightside" in _out, "Print both UK companies"\nassert "Kumo" not in _out and "Lago" not in _out, "Only the UK ones"`,
            hint: 'for c in companies: then if c["country"] == "UK": then print(c["name"])', solution: `companies = [\n    {"name": "Northwind", "country": "UK"},\n    {"name": "Kumo", "country": "Japan"},\n    {"name": "Brightside", "country": "UK"},\n    {"name": "Lago", "country": "Italy"},\n]\nfor c in companies:\n    if c["country"] == "UK":\n        print(c["name"])` },
        ],
      },
      // ---------------------------------------------------------------- 11
      {
        id: 's1-11', title: 'Reading errors',
        real: 'When Claude Code gets stuck, read the bottom line of the error yourself first. Often you\'ll spot the problem faster than it does.',
        steps: [
          { t: 'learn', text: 'An error is Python telling you what went wrong and where.\n\n**Read the bottom line first.** It gives the kind of error and a short reason. Run this.', code: `name = "Ana"\nprint(nmae)` },
          { t: 'learn', text: "Then find the **line number**. That's where Python noticed the problem. The real mistake is usually on that line or the one above." },
          { t: 'learn', text: "The common ones:\n- **NameError**: Python doesn't know that name. Usually a typo, or text missing its quotes.\n- **SyntaxError**: something's missing, like a bracket, a quote or a colon.\n- **IndentationError**: the spaces at the start of a line are wrong.\n- **TypeError**: mixing things that don't go together, like text + a number.\n- **KeyError**: that key isn't in the dictionary.\n- **IndexError**: that position isn't in the list." },
          { t: 'mcq', q: 'Which error does this cause?', code: `print("Total: " + 5)`, options: ['NameError', 'TypeError', 'KeyError'], answer: 1, why: 'Text + a number is mixing things that don\'t go together.' },
          { t: 'mcq', q: 'What happens?', code: `lead = {"name": "Ana"}\nprint(lead["Name"])`, options: ['KeyError', 'IndexError', 'It prints Ana'], answer: 0, why: 'Capitals matter. "Name" and "name" are different keys.' },
          { t: 'recall', q: 'Which line of an error do you read first?', a: 'The bottom one: the error type and reason. Then the line number.' },
          { t: 'recall', q: 'What usually causes a NameError?', a: 'A typo in a name, or text missing its quotes.' },
          { t: 'recall', q: 'What usually causes a SyntaxError?', a: 'Something missing: a bracket, a quote or a colon.' },
          { t: 'code', task: 'This has three mistakes. Python shows them one at a time. Fix them so it prints `Ana: 3 nights`.', starter: `guest = "Ana"\nnights = 3\nif nights > 0\nprint(f"{Guest}: {nights} nights")\n`,
            check: `assert "Ana: 3 nights" in _out, "It should print: Ana: 3 nights"`,
            hint: 'A colon missing, a line not pushed in, and a capital letter.', solution: `guest = "Ana"\nnights = 3\nif nights > 0:\n    print(f"{guest}: {nights} nights")` },
          { t: 'code', task: 'Two mistakes. Fix it so it prints `70 points`.', starter: `lead = {"name": "Ben", "score": 70}\nprint(lead["Score"] + " points")\n`,
            check: `assert "70 points" in _out, "It should print: 70 points"`,
            hint: "A capital letter, and joining a number to text. An f-string fixes the second: f\"{lead['score']} points\"", solution: `lead = {"name": "Ben", "score": 70}\nprint(f"{lead['score']} points")` },
        ],
      },
      // ---------------------------------------------------------------- 12
      {
        id: 's1-12', title: "Reading code you didn't write",
        real: 'This is the skill that matters most when you build with AI. Claude writes it. You check it does what you think.',
        steps: [
          { t: 'learn', text: 'To understand code, act like the computer. Go top to bottom, one line at a time, and keep track of what each variable holds.\n\nSay what this prints **before** you tap Run.', code: `total = 0\nfor n in [5, 10, 15]:\n    if n > 6:\n        total = total + n\nprint(total)` },
          { t: 'learn', text: '25. The 5 is skipped because it isn\'t bigger than 6.\n\nWith a whole file you didn\'t write, read in this order:\n1. The function names. They tell you what it does.\n2. The bottom of the file. That\'s usually where it starts running.\n3. Only then, the inside of the functions you care about.' },
          { t: 'mcq', q: 'What does this show?', code: `x = 2\nx = x * 3\nx = x + 1\nprint(x)`, options: ['7', '9', '6'], answer: 0, why: '2, then 2 × 3 = 6, then 6 + 1 = 7.' },
          { t: 'mcq', q: 'What does this show?', code: `def label(score):\n    if score >= 80:\n        return "hot"\n    return "cold"\n\nprint(label(80))`, options: ['hot', 'cold', 'hot, then cold'], answer: 0, why: '80 >= 80 is True, and return stops the function there.' },
          { t: 'mcq', q: 'What does this show?', code: `leads = [\n    {"name": "Ana", "replied": True},\n    {"name": "Ben", "replied": False},\n    {"name": "Cho", "replied": True},\n]\ncount = 0\nfor lead in leads:\n    if lead["replied"]:\n        count = count + 1\nprint(count)`, options: ['1', '2', '3'], answer: 1, why: 'Ana and Cho have replied set to True.' },
          { t: 'recall', q: 'How do you work out what code does without running it?', a: 'Go line by line, top to bottom, tracking what each variable holds.' },
          { t: 'recall', q: 'Opening a file you didn\'t write: what do you read first?', a: 'The function names. Then the bottom, where it starts running.' },
          { t: 'code', task: 'Change one number so this prints `30`.', starter: `total = 0\nfor n in [5, 10, 15]:\n    if n > 6:\n        total = total + n\nprint(total)\n`,
            check: `assert _out.strip() == "30", "It should print 30. Which number decides what gets skipped?"`,
            hint: 'The 6 decides that 5 is skipped. What if it were lower?', solution: `total = 0\nfor n in [5, 10, 15]:\n    if n > 4:\n        total = total + n\nprint(total)` },
        ],
      },
      // ---------------------------------------------------------------- 13
      {
        id: 's1-13', title: 'Stage project: a research tool',
        real: 'This is the shape of a GTM or automation take-home test: get data, score it, report on it.',
        steps: [
          { t: 'learn', text: 'This puts the whole stage together. You have a list of companies. You\'ll score each one, then print a short report of the best.\n\nIt\'s the same job a lead-scoring table in Clay does.' },
          { t: 'code', task: "Write `score(company)` that **returns** a number:\n- Start at 0\n- Add 50 if `employees` is between 10 and 200 (10 and 200 count)\n- Add 30 if `hiring` is `True`\n- Add 20 if `country` is `\"UK\"`",
            starter: `def score(company):\n    points = 0\n    # your checks here\n    return points\n`,
            check: `assert "score" in globals() and callable(score), "Keep the function called score"\ntests = [\n    ({"employees": 45, "hiring": True, "country": "UK"}, 100),\n    ({"employees": 900, "hiring": True, "country": "Japan"}, 30),\n    ({"employees": 200, "hiring": False, "country": "France"}, 50),\n    ({"employees": 10, "hiring": False, "country": "UK"}, 70),\n    ({"employees": 5, "hiring": False, "country": "Spain"}, 0),\n]\nfor c, want in tests:\n    _, got = _call(score, c)\n    assert got == want, f"For {c} it should return {want}. Yours returned {got!r}."`,
            hint: 'Three separate ifs, each adding to points. For the size: if company["employees"] >= 10 and company["employees"] <= 200:',
            solution: `def score(company):\n    points = 0\n    if company["employees"] >= 10 and company["employees"] <= 200:\n        points = points + 50\n    if company["hiring"]:\n        points = points + 30\n    if company["country"] == "UK":\n        points = points + 20\n    return points` },
          { t: 'code', task: 'Now the report. Loop over `companies` and print each one scoring 70 or more, like `Northwind: 100`.',
            starter: `def score(company):\n    points = 0\n    if company["employees"] >= 10 and company["employees"] <= 200:\n        points = points + 50\n    if company["hiring"]:\n        points = points + 30\n    if company["country"] == "UK":\n        points = points + 20\n    return points\n\ncompanies = [\n    {"name": "Northwind", "employees": 45, "hiring": True, "country": "UK"},\n    {"name": "Kumo", "employees": 900, "hiring": True, "country": "Japan"},\n    {"name": "Brightside", "employees": 12, "hiring": False, "country": "UK"},\n    {"name": "Lago", "employees": 150, "hiring": True, "country": "Italy"},\n    {"name": "Tiny Co", "employees": 3, "hiring": False, "country": "UK"},\n]\n\n# your report here\n`,
            check: `assert "for " in _code, "Use a loop"\nfor line in ["Northwind: 100", "Brightside: 70", "Lago: 80"]:\n    assert line in _out, f"Expected a line: {line}"\nassert "Kumo" not in _out and "Tiny Co" not in _out, "Only companies scoring 70 or more"`,
            hint: 'for c in companies: then s = score(c), then if s >= 70: print(f"{c[\'name\']}: {s}")',
            solution: `def score(company):\n    points = 0\n    if company["employees"] >= 10 and company["employees"] <= 200:\n        points = points + 50\n    if company["hiring"]:\n        points = points + 30\n    if company["country"] == "UK":\n        points = points + 20\n    return points\n\ncompanies = [\n    {"name": "Northwind", "employees": 45, "hiring": True, "country": "UK"},\n    {"name": "Kumo", "employees": 900, "hiring": True, "country": "Japan"},\n    {"name": "Brightside", "employees": 12, "hiring": False, "country": "UK"},\n    {"name": "Lago", "employees": 150, "hiring": True, "country": "Italy"},\n    {"name": "Tiny Co", "employees": 3, "hiring": False, "country": "UK"},\n]\n\nfor c in companies:\n    s = score(c)\n    if s >= 70:\n        print(f"{c['name']}: {s}")` },
          { t: 'recall', q: 'What are the three parts of a research tool?', a: 'Get the data. Score or filter each row. Report the results.' },
          { t: 'learn', laptop: true, stageProject: 1, text: "The rule: you must be able to explain every line. Anything you can't, ask Claude to explain until you can. That's what an interviewer will ask you to do.\n\n**Make it count as evidence**\n- Use real data from the kind of company you want to work for.\n- Put it on GitHub.\n- Write five lines: the problem, what you built, what it found, what you'd do next, what you learned.\n\nThat write-up is what you send with applications." },
        ],
      },
    ],
  },
  {
    id: 2, title: 'Building apps', locked: true,
    blurb: 'Make apps people use in a browser: screens, user accounts, saving data, putting it online.',
    project: 'A small app with log-in and a dashboard that real people use.',
  },
  {
    id: 3, title: 'Connecting systems', locked: true,
    blurb: 'Plan how apps fit together, move data between them, and stop one failure breaking everything.',
    project: 'A system that connects several apps and processes information automatically.',
  },
  {
    id: 4, title: 'Building with AI', locked: true,
    blurb: 'Connect AI models to your apps, give them tools, let them search your documents, and test how often they are right.',
    project: 'An AI research assistant that finds information, analyses it and takes action.',
  },
  {
    id: 5, title: 'Making it reliable', locked: true,
    blurb: 'Automatic tests, security, catching failures and safe updates.',
    project: 'Take one of your apps and make it reliable enough for paying customers.',
  },
];

// Job tryouts. learn = the order of stages 2-5 that matters most for this job.
// projects = each stage's laptop project, done the way this job would do it (shown to the learner once this job leads).
// Every one uses only what that stage taught, uses real data, and produces something an employer in this job would recognise.
const ROLES = [
  {
    id: 'gtm', title: 'GTM Engineer',
    projects: { 1: "Pull 50 real software companies from a public list. Score each on signs they're ready to buy, like hiring for sales or marketing, or recent funding. Save the top 10 with the reason each scored high." },
    what: 'Builds the systems that find, reach and win customers for a company. GTM means "go to market": getting a product to the people who buy it.',
    day: ['Build automations that find companies likely to buy, and research them.', 'Set up outreach that sends the right message to the right person.', 'Connect the tools: the customer database, email tools, data tools.', 'Check with the sales team what is working and fix what isn\'t.'],
    drains: 'You sit close to sales targets. When sales are down, the pressure lands on you too.',
    pay: '£55–85k', hires: 'Software companies with 20–500 staff',
    learn: [4, 3, 5, 2],
    intro: 'A software company\'s free sign-ups land in a spreadsheet. Sales reply about two days later. Most sign-ups never answer.',
    steps: [
      { q: 'What do you build first?', options: ['A new website design', 'Send each new sign-up to the right salesperson within 5 minutes, with facts about their company attached', 'A report on last year\'s sign-ups'], answer: 1, why: 'Speed is the problem here. People contacted while they\'re still thinking about the product answer far more often.' },
      { q: 'A sign-up uses a gmail.com address. What do you do?', options: ['Delete it', 'Mark it lower priority and try to find their company another way', 'Send it to sales like the others'], answer: 1, why: 'A personal email hides the company. Look it up rather than throwing it away, but don\'t spend a salesperson\'s time on it first.' },
      { q: 'How do you know it worked?', options: ['Sales say it feels better', 'Compare reply speed and meetings booked, before and after', 'Count how many automations you built'], answer: 1 },
    ],
  },
  {
    id: 'automation', title: 'AI Automation Engineer',
    projects: { 1: 'Take 30 real emails or documents from your own work (remove names first). Pull out the same few details from each into one spreadsheet, and flag any that look wrong or are missing something.' },
    what: 'Builds systems, often using AI, that do a business\'s repetitive work automatically.',
    day: ['Sit with a team and find the work they repeat every week.', 'Build a flow: information comes in, AI reads or writes something, the result lands where it\'s needed.', 'Add checks that catch the AI\'s mistakes.', 'Fix things when another tool changes and breaks your flow.'],
    drains: 'A lot of fixing. Tools change, data arrives messy, and things break that you didn\'t touch.',
    pay: '£60–90k', hires: 'Any business with a lot of admin; also agencies that build this for clients',
    learn: [4, 3, 5, 2],
    intro: 'An accounts team types 200 invoices a week from PDFs into their accounting software.',
    steps: [
      { q: 'What is the AI\'s job here?', options: ['Read each PDF and pull out supplier, date and total', 'Decide which invoices to pay', 'Replace the accounting software'], answer: 0, why: 'Give AI a narrow job you can check. Decisions about money stay with people.' },
      { q: 'Sometimes the AI reads a total wrong. What do you add?', options: ['Nothing, it\'s right most of the time', 'A check that the line items add up to the total. If not, a person looks at it', 'Tell the AI to be more careful'], answer: 1, why: 'A plain rule catches AI mistakes every time. Asking the AI nicely doesn\'t.' },
      { q: 'What do you report back to the business?', options: ['Hours saved a week, and how many invoices still needed a person', 'How many times the AI ran', 'Which AI model you used'], answer: 0 },
    ],
  },
  {
    id: 'growth', title: 'Growth Engineer',
    projects: { 1: "Collect the pricing pages of 30 real software companies in one market. Record each one's free trial, cheapest plan and price. Report the patterns and where one company stands out." },
    what: 'Builds and tests changes to a product to get more people signing up, paying and staying.',
    day: ['Look at the numbers to find where people give up.', 'Build small changes: a sign-up step, an email, a pricing page.', 'Run tests: half of users see the change, half don\'t, then compare.', 'Drop what doesn\'t work, keep what does.'],
    drains: 'Most tests don\'t win. You need to be comfortable being wrong often.',
    pay: '£60–90k', hires: 'Software and app companies with lots of users',
    learn: [2, 5, 3, 4],
    intro: '1,000 people start a free trial each month. 40 end up paying.',
    steps: [
      { q: 'Where do you look first?', options: ['What trial users do on day one, and where they stop', 'The logo', 'Adding more features'], answer: 0 },
      { q: 'You test a new welcome email. After a week: 23 paid with the new email, 20 with the old one. What now?', options: ['Switch everyone to the new one, it won', 'Keep the test running. A gap that small could be luck', 'Stop, it didn\'t work'], answer: 1, why: 'Small differences on small numbers are often chance. Wait until the gap is big enough to trust.' },
    ],
  },
  {
    id: 'aiproduct', title: 'AI Product Engineer',
    projects: { 1: 'Collect 100 real reviews of one app. Sort them by what people complain about or ask for. Report the top 3 things users want, with a real quote for each.' },
    what: 'Builds features inside a software product that use AI, and makes them good enough that people rely on them.',
    day: ['Read user feedback and watch how people use the app.', 'Build an AI feature into the app, from the screen to the stored data.', 'Test the AI on lots of real examples to see how often it\'s right.', 'Keep cost and speed under control.'],
    drains: 'Hard to know when it\'s finished. The AI is right most of the time, and the last few problems take the longest.',
    pay: '£70–110k', hires: 'Software startups building AI products',
    learn: [2, 4, 5, 3],
    intro: 'Users of a writing app keep asking for a "make this shorter" button.',
    steps: [
      { q: 'What do you build first?', options: ['The button, for a small group of users, and watch how they use it', 'A settings page with every way to rewrite text', 'Nothing until a big survey is done'], answer: 0 },
      { q: 'Testers say it sometimes cuts important facts. How do you fix it properly?', options: ['Collect 50 real examples, write down what a good result is for each, change the AI\'s instructions and score it against them', 'Tell users to check it', 'Try a few times until it looks better'], answer: 0, why: 'Scoring against real examples turns "looks better" into a number you can trust.' },
      { q: 'It costs more to run than users pay. First thing to try?', options: ['A smaller, cheaper AI model, checking the score holds', 'Remove the feature', 'Raise prices for everyone'], answer: 0 },
    ],
  },
  {
    id: 'product', title: 'Product Engineer',
    projects: { 1: "Collect 100 real reviews of one app. Find where users get stuck or give up. Report the 3 biggest problems and what you'd change first." },
    what: 'Builds and improves a software product end to end, from the screen to the data behind it, and helps decide what to build.',
    day: ['Read feedback and watch how people use the app.', 'Build a feature end to end: screen, logic, stored data.', 'Ship small changes often and check they helped.', 'Agree with designers and the team what comes next.'],
    drains: 'Plenty of coordinating with others. And you look after code long after the fun part.',
    pay: '£60–100k', hires: 'Software startups with small product teams',
    learn: [2, 5, 3, 4],
    intro: '40% of new users give up on step 3 of a 5-step setup.',
    steps: [
      { q: 'What do you do first?', options: ['Watch recordings of, or talk to, five users who gave up there', 'Rebuild the whole setup', 'Write a help article'], answer: 0 },
      { q: 'Step 3 asks for their company\'s tax number. Most don\'t have it to hand. Smallest fix?', options: ['Make it optional and ask later', 'Remove setup entirely', 'Add a big red warning'], answer: 0 },
      { q: 'How do you know it worked?', options: ['Compare how many finish setup, before and after', 'Ask the team', 'It\'s obvious'], answer: 0 },
    ],
  },
  {
    id: 'internal', title: 'Internal Tools Engineer',
    projects: { 1: 'Take two exports from a tool a team you know uses (remove names first). Combine them into one report that answers a question the team asks every week.' },
    what: 'Builds the apps a company\'s own staff use: dashboards, admin screens, tools that save them time.',
    day: ['Sit with a team and see where they lose time.', 'Build a screen or tool that pulls their information into one place.', 'Set who can see and change what.', 'Keep the tools working as the company changes.'],
    drains: 'Your users are colleagues, so feedback is fast, but the work is less visible outside the company.',
    pay: '£50–80k', hires: 'Growing companies with big operations or support teams',
    learn: [2, 3, 5, 4],
    intro: 'Support staff open four different tools to answer one question: "where\'s my order?"',
    steps: [
      { q: 'What do you build?', options: ['One screen: type an order number, see the order, payment and delivery together', 'A new support ticket system', 'A training document'], answer: 0 },
      { q: 'Who can issue refunds from it?', options: ['Everyone who can open it', 'Only the people who can already, set by their job role', 'Nobody'], answer: 1, why: 'Never give a tool more power than its users already have.' },
    ],
  },
  {
    id: 'solutions', title: 'AI Solutions Engineer',
    projects: { 1: "Take a real company's public help pages. List the 20 questions their customers ask most, and score which ones a computer could answer on its own." },
    what: 'Works directly with a company\'s clients to build AI solutions for their particular problems. Also called Forward Deployed Engineer.',
    day: ['Calls with clients to understand their problem.', 'Build a working demo fast, often with their real data.', 'Turn the demo into something they use every day.', 'Tell your own product team what clients keep asking for.'],
    drains: 'Lots of calls, often at awkward hours across time zones. Every client is different, so you go less deep.',
    pay: '£70–110k', hires: 'AI companies selling to businesses',
    learn: [4, 3, 5, 2],
    intro: 'On a call, a client says: "We want AI to answer all our customer emails."',
    steps: [
      { q: 'What do you say?', options: ['"Sure, we\'ll build that"', '"Which kind of email comes in most? Let\'s start with that one"', '"AI can\'t do that"'], answer: 1 },
      { q: 'Their emails are messy and spread over three inboxes. What do you do for the demo?', options: ['Take 100 real emails of the top kind, clean those, and build on them', 'Wait until they tidy all their data', 'Use made-up emails'], answer: 0 },
      { q: 'The demo works. They want it live next week. What do you insist on?', options: ['The AI drafts, a person approves before anything sends, at least at first', 'Send everything automatically', 'Another month of testing'], answer: 0 },
    ],
  },
  {
    id: 'fullstack', title: 'Full-stack Engineer',
    projects: { 1: 'Pull data from a free public API, like exchange rates. Save it to a file each time it runs, and report what changed since the last run.' },
    what: 'Builds whole applications: the screens people see and the systems behind them. Usually works from a plan someone else made.',
    day: ['Pick up a task from the team\'s list.', 'Build it: screen, logic, stored data.', 'Write tests and have a teammate check your code.', 'Fix bugs others report.'],
    drains: 'Less say in what gets built and why. More time on code quality for its own sake.',
    pay: '£50–85k', hires: 'Almost every software company',
    learn: [2, 5, 3, 4],
    intro: 'Your task from the team list: add an "Export to spreadsheet" button to a reports page.',
    steps: [
      { q: 'What do you check first?', options: ['Where the report\'s data comes from and how big it can get', 'What colour the button should be', 'Why customers want it'], answer: 0, why: 'In this job the "why" is usually decided already. Your part is building it well.' },
      { q: 'Some customers have 500,000 rows. Exporting freezes the page. The fix?', options: ['Build the file in the background and email a link when it\'s ready', 'Limit exports to 100 rows', 'Tell them it isn\'t supported'], answer: 0 },
    ],
  },
  {
    id: 'founder', title: 'Technical Founder',
    projects: { 1: "Find 50 real people describing one problem online. Score how badly each has it. Report the 10 you'd talk to first, and why." },
    what: 'Starts a software business: finds a problem, builds the product and gets customers to pay.',
    day: ['Talk to possible customers.', 'Build the product, often alone.', 'Sell it, market it, answer support.', 'Decide everything, including what not to do.'],
    drains: 'No salary until it works, and most don\'t. You do every job, including the ones you dislike.',
    pay: 'Nothing for a while, possibly a lot later', hires: 'Nobody. You hire yourself',
    learn: [2, 4, 3, 5],
    intro: 'You have an idea for a tool. No customers yet.',
    steps: [
      { q: 'First step?', options: ['Build it fully, then launch', 'Talk to 10 people who\'d use it and ask how they handle the problem today', 'Design a logo'], answer: 1 },
      { q: 'Five of them have the problem and use spreadsheets for it. What do you build?', options: ['The smallest thing that solves it for those five, then ask them to pay', 'A full app with every feature', 'Nothing yet, more research'], answer: 0 },
      { q: 'Two say they\'d pay £30 a month. What now?', options: ['Ask them to pay now, before it\'s finished', 'Build for six months, then ask', 'Give it away free'], answer: 0, why: 'Money changing hands is the only signal you can trust. Promises to pay often vanish.' },
    ],
  },
];
