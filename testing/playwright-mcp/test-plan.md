# RaiseMath test plan for Playwright MCP

Paste everything below the line into your AI client once Playwright MCP is set up (see `README.md`) and the app is
running on <http://localhost:4173>. The expected values come from the app's own engine for these exact inputs.

---

You are testing RaiseMath, a fundraising calculator, with the Playwright browser tools. The app runs at
http://localhost:4173. A test stub stands in for Claude, so Bob's answers are canned (a banner on the page says so);
judge the page's behaviour, not the wording of Bob's answers. For each step, report PASS or FAIL with what you saw.
Don't stop at the first failure. At the end, list the browser console errors, if any.

**0. Page loads.** Open http://localhost:4173.
Expect: the heading "Meet Bob. He checks the maths first." and the banner "Claude stub active: Bob's answers are canned (testing only)".

**1. Bob uses his tools.** In the "Meet Bob" section, type "How long does the money last?" into the text box named
"Ask Bob" (placeholder "Ask Bob about BLCKOUT…") and press the "Ask" button next to it.
Expect: an answer starting "[Claude stub] BLCKOUT: in the base case the cash lasts 20 months". Then click "Open the
tool" (top right): the "Months of runway" tile also says 20.

**2. Excel cash flow.** Click "Forecast" in the top navigation, then "Download cash flow (.xlsx)".
Expect: the message "Saved blckout-cash-flow.xlsx." and a downloaded file named blckout-cash-flow.xlsx.

**3. Break-even is only counted when it lasts** (fixed in this PR). Click "Open the tool"; you are on the Numbers
screen. Set these fields (clear each field, then type the number):
- "Amount you're raising": 100000
- "Revenue per month today (MRR)": 12000
- "How fast revenue grows each month": 0
- "Revenue per month the next round needs": 0
- "What's left of each sale (gross margin)": 100
- "Monthly costs today": 10000
- "Costs grow per month": 0
- open "More options", then "Revenue starts in month": 0

Expect: the status pill at the top of the tool says "Default alive" and "Months of runway" says ∞.

Then open the "Use of funds" screen and click "Build the plan". It fills in the example's four spend lines
(1,600, 2,200, 1,400 and 300 a month, starting in months 1, 4, 9 and 1).
Expect: the status is no longer "Default alive" (it says "Milestone late") and "Months of runway" says 35.
(Before the fix it still said "Default alive", because month 1 was profitable.)

Then click "+ Add a line", and set "New line: per month" to 20000 and "New line: from month" to 4.
Expect: the status says "Runway short" and "Months of runway" says 7. (Before the fix: "Default alive".)

**4. The "Spend less" fix cuts what it says.** Open the "Forecast" screen. Under "The money runs out before
break-even. Pick one fix." the "Spend less" card says "Cut costs 66%, to €4,023 a month". Click its "Apply this fix".
Expect: the status says "Default alive". Open "Cap table & round" and look at the month-by-month table: month 1
costs are €4,000 (within rounding of €4,023). (Before the fix, month 1 costs stayed far higher.)

**5. Slide rewrite and one-pager.** Open "Pitch & export" and click "Rewrite the words with Bob".
Expect: the slide headline becomes "[Claude stub] The plan, in plain words" and the slide is marked "words by Bob".
Then click "Download (.html)" under One-pager.
Expect: a message starting "Saved BLCKOUT-round-summary.html." and a downloaded file of that name.

**6. Console.** List any errors in the browser console. Expected: none from the app (blocked font requests are fine).
