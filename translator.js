var grammar = null;

function getGrammar() {
	if (!grammar) {
		grammar = tracery.createGrammar(EXPAND);
		grammar.addModifiers(tracery.baseEngModifiers);
	}
	return grammar;
}

function say(symbol, word) {
	var g = getGrammar();
	g.pushRules("word", [word || ""]);
	var text = g.flatten("#" + symbol + "#");
	g.popRules("word");
	return text;
}

function getArtworks() {
	return EXAMPLE;
}

var rules = null;

function getRules() {
	if (!rules) {
		rules = [];
		RULES.split("\n").forEach(function (line) {
			line = line.trim();
			if (line === "" || line.indexOf("//") === 0 || line.indexOf("=>") < 0) { return; }
			var halves = line.split("=>");
			var words = halves[0].split("|").map(function (w) { return w.trim(); }).filter(Boolean);
			rules.push({
				re: new RegExp("\\b(" + words.join("|") + ")\\b", "gi"),
				symbol: halves[1].trim()
			});
		});
	}
	return rules;
}

function escapeHTML(s) {
	return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function matchCase(original, replacement) {
	var c = original[0];
	if (c === c.toUpperCase() && c !== c.toLowerCase()) {
		return replacement[0].toUpperCase() + replacement.slice(1);
	}
	return replacement;
}

function translate(input) {
	var chance = 0.8;
	var slots = [];
	var text = escapeHTML(input.replace(/\r/g, ""));

	getRules().forEach(function (rule) {
		text = text.replace(rule.re, function (match) {
			if (Math.random() > chance) { return match; }
						slots.push({ from: match, to: matchCase(match, say(rule.symbol, match)) });
			return "\u0001" + (slots.length - 1) + "\u0001";
		});
	});

	text = text.replace(/\b([Aa])n? \u0001(\d+)\u0001/g, function (all, a, i) {
		var article = /^[aeiou]/i.test(slots[i].to) ? "n" : "";
		return a + article + " \u0001" + i + "\u0001";
	});

	text = text.replace(/\u0001(\d+)\u0001/g, function (all, i) {
		return escapeHTML(slots[i].to);
	});

	var paragraphs = text.split(/\n\s*\n/).map(function (para) {
		var sentences = para.match(/[^.!?]+(?:[.!?]+|$)/g) || [para];
		return sentences.map(function (s) {
			if (s.trim().length > 40 && Math.random() < chance * 0.5) {
				s = s.replace(/([.!?]*)(\s*)$/, ", " + escapeHTML(say("tag")) + "$1$2");
			}
			if (Math.random() < 0.3) {
				s = s.replace(", ", ", like, ");
			}
			return s;
		}).join("").trim();
	});

	return escapeHTML(say("opener")) + " " + paragraphs.join("\n\n") + " " + escapeHTML(say("closer"));
}

var input       = document.getElementById("input");
var examplesBox = document.querySelector(".examples-box");
function updateExamples() {
	examplesBox.hidden = input.value !== "";
}
var placeholder = document.getElementById("placeholder");
var emptyMsg    = document.getElementById("empty");
var output      = document.getElementById("output");

var currentTitle  = "";
var currentArtist = "";

function growTextBox() {
	input.style.height = "auto";
	input.style.height = input.scrollHeight + "px";
		updateExamples();
}

function showTitle() {
	document.querySelectorAll(".title").forEach(function (el) { el.textContent = currentTitle; });
	document.querySelectorAll(".artist").forEach(function (el) { el.textContent = currentArtist; });
}

function showResult() {
	var empty = input.value.trim() === "";
	placeholder.hidden = true;
	emptyMsg.hidden = !empty;
	output.hidden = empty;

	if (!empty) {
		document.getElementById("slang").innerHTML = translate(input.value);
	}
	showTitle();
}

input.addEventListener("input", function () {
	if (currentTitle !== "") {
		currentTitle = "";
		currentArtist = "";
		showTitle();
		clearActive();
	}
	growTextBox();
});

document.getElementById("translate").addEventListener("click", showResult);

document.getElementById("new").addEventListener("click", function () {
	input.value = "";
		updateExamples();
	currentTitle = "";
	currentArtist = "";
	showTitle();
	output.hidden = true;
	emptyMsg.hidden = true;
	placeholder.hidden = false;
	clearActive();
	growTextBox();
	input.focus();
});

var toolbar = document.getElementById("examples");

function clearActive() {
	document.querySelectorAll(".nav-link").forEach(function (el) { el.classList.remove("active"); });
}

getArtworks().forEach(function (art) {
	var button = document.createElement("button");
	button.className = "nav-link";
	button.textContent = art.title;
	button.addEventListener("click", function () {
		input.value = art.label;
		updateExamples();
		currentTitle = art.title;
		currentArtist = art.artist + ", " + art.date;
		growTextBox();
		showResult();
		clearActive();
		button.classList.add("active");
	});
	toolbar.appendChild(button);
});

window.addEventListener("resize", growTextBox);
