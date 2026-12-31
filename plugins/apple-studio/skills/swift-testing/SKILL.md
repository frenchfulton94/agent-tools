---
name: swift-testing
description: Test design for Apple-platform apps with the Swift Testing framework - what to test at each layer of a SwiftUI app, hand-written protocol-based test doubles, and parameterized tests. Use when writing or restructuring Swift tests, deciding what deserves a test, faking the network, time, or storage, reviewing test quality, writing a performance test, or migrating XCTest code. Not for running an existing suite (xcode-loop).
---

# Swift testing

For the TDD process itself (red-green-refactor discipline), use the superpowers
TDD skill if it is installed. This skill carries the Swift specifics:
- Swift Testing syntax, suites, traits, parameterization, async tests, the XCTest migration table → `references/swift-testing-framework.md`
- What to test per layer, and what not to → `references/what-to-test.md`
- Doubles, controlling time/network/storage, adding a seam to untested code → `references/test-doubles.md`

Rules:
- New tests use Swift Testing (`@Test`), with two exceptions that stay on
  XCTest: a target already standardized on it, and performance or UI tests,
  because Swift Testing has no measurement or UI-automation API.
- Run tests via the xcode-loop skill's verified commands.
- Delete a test that cannot fail for a real reason.
- Diagnosing *why* the code is slow is the `apple-performance` skill.
