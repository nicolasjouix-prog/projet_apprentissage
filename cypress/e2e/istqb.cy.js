function getCurrentQuestion() {
  return cy.window().then((win) => JSON.parse(win.eval("JSON.stringify(deck[current])")));
}

function selectAnswerIndexes(indexes) {
  indexes.forEach((index) => {
    cy.get("#options .option-card").eq(index).click();
  });
}

function submitCurrentQuestion(correct) {
  return getCurrentQuestion().then((question) => {
    const answerIndexes = question.answerIndexes;
    const selectedIndexes = correct
      ? answerIndexes
      : question.shuffledOptions
          .map((_, index) => index)
          .filter((index) => !answerIndexes.includes(index))
          .slice(0, 1);

    selectAnswerIndexes(selectedIndexes);
    cy.get("#validateButton").click();
    return cy.wrap({ question, selectedIndexes });
  });
}

describe("Application de révision ISTQB", () => {
  beforeEach(() => {
    cy.visit("/");
  });

  it("affiche une question et un score initial de 0 %", () => {
    cy.get("#questionText").should("be.visible").and("not.be.empty");
    cy.get("#options .option-card").should("have.length.greaterThan", 1);
    cy.get("#scoreTop").should("have.text", "0%");
    cy.get("#questionCount").should("contain", "/");
  });

  it("valide une bonne réponse et affiche le feedback positif et sa justification", () => {
    submitCurrentQuestion(true).then(({ question }) => {
      cy.get("#feedback")
        .should("be.visible")
        .and("have.class", "bg-emerald/5");
      cy.get("#feedbackTitle").should("contain.text", "Bonne réponse");
      cy.get("#explanation").should("have.text", question.explanation);
      cy.get("#options .option-card.correct").should(
        "have.length",
        question.answerIndexes.length,
      );
    });
  });

  it("signale une mauvaise réponse en rouge et met en évidence la bonne réponse", () => {
    submitCurrentQuestion(false).then(({ question }) => {
      cy.get("#feedback")
        .should("be.visible")
        .and("have.class", "bg-coral/5");
      cy.get("#feedbackTitle").should("contain.text", "pas la bonne réponse");
      cy.get("#options .option-card.correct").should(
        "have.length",
        question.answerIndexes.length,
      );
      cy.get("#explanation").should("have.text", question.explanation);
    });
  });

  it("passe à la question suivante et réinitialise la sélection", () => {
    cy.get("#questionText").invoke("text").then((firstQuestion) => {
      submitCurrentQuestion(true);
      cy.get("#nextButton").click();
      cy.get("#questionText").should(($question) => {
        expect($question.text()).not.to.equal(firstQuestion);
      });
      cy.get("#options .option-card").should("have.length.greaterThan", 1);
      cy.get('#options .option-card[aria-checked="true"]').should("not.exist");
      cy.get("#feedback").should("have.class", "hidden");
      cy.get("#validateButton").should("be.disabled");
    });
  });

  it("calcule exactement 67 % après deux bonnes réponses et une mauvaise", () => {
    submitCurrentQuestion(true).then(() => {
      cy.get("#nextButton").click();
      submitCurrentQuestion(true).then(() => {
        cy.get("#nextButton").click();
        submitCurrentQuestion(false).then(() => {
          cy.get("#scoreTop").should("have.text", "67%");
        });
      });
    });
  });

  it("vérifie l’intégrité de chaque question et de ses réponses", () => {
    cy.window().then((win) => {
      const questions = JSON.parse(win.eval("JSON.stringify(questions)"));

      expect(questions, "banque de questions non vide").to.be.an("array").and.not.be.empty;
      expect(questions, "exactement soixante questions").to.have.length(60);
      questions.forEach((question, index) => {
        expect(question.chapter, `question ${index + 1}: chapitre`).to.be.a("string").and.not.be
          .empty;
        expect(question.level, `question ${index + 1}: niveau`).to.be.a("string").and.not.be.empty;
        expect(question.objective, `question ${index + 1}: objectif`).to.be.a("string").and.not.be
          .empty;
        expect(question.question, `question ${index + 1}: énoncé`).to.be.a("string").and.not.be
          .empty;
        expect(question.explanation, `question ${index + 1}: explication`).to.be.a("string").and
          .not.be.empty;
        expect(question.options, `question ${index + 1}: choix`).to.be.an("array").with.length
          .greaterThan(1);
        question.options.forEach((option, optionIndex) => {
          expect(option.text, `question ${index + 1}, choix ${optionIndex + 1}`)
            .to.be.a("string")
            .and.not.be.empty;
        });

        const answerIndexes = Array.isArray(question.answer)
          ? question.answer
          : [question.answer];
        expect(answerIndexes, `question ${index + 1}: réponse correcte`)
          .to.be.an("array")
          .and.not.be.empty;
        expect(new Set(answerIndexes).size, `question ${index + 1}: réponses sans doublon`).to.equal(
          answerIndexes.length,
        );
        answerIndexes.forEach((answerIndex) => {
          expect(answerIndex, `question ${index + 1}: index de réponse`)
            .to.be.a("number")
            .and.satisfy(Number.isInteger);
          expect(answerIndex, `question ${index + 1}: index dans les choix`).to.be.at.least(0).and
            .below(question.options.length);
        });
      });
    });
  });
});
