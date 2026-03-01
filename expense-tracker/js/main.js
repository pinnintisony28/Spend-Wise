document.addEventListener("DOMContentLoaded", function () {

    const counters = document.querySelectorAll(".counter");

    counters.forEach(counter => {
        const target = +counter.getAttribute("data-target");
        const duration = 2000;
        let startTime = null;

        function animateCounter(timestamp) {
            if (!startTime) startTime = timestamp;

            const progress = timestamp - startTime;
            const percentage = Math.min(progress / duration, 1);

            const currentValue = Math.floor(percentage * target);
            counter.innerText = currentValue.toLocaleString();

            if (percentage < 1) {
                requestAnimationFrame(animateCounter);
            } else {
                counter.innerText = target.toLocaleString();
            }
        }

        requestAnimationFrame(animateCounter);
    });

});
// ================= SAVE FEEDBACK TO LOCAL STORAGE =================

document.addEventListener("DOMContentLoaded", function () {

    const feedbackForm = document.querySelector(".feedback-form");

    if (feedbackForm) {

        feedbackForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const name = feedbackForm.querySelector("input[type='text']").value;
            const email = feedbackForm.querySelector("input[type='email']").value;
            const message = feedbackForm.querySelector("textarea").value;

            const feedbackData = {
                name,
                email,
                message,
                date: new Date().toLocaleString()
            };

            let feedbackList = JSON.parse(localStorage.getItem("feedbackList")) || [];

            feedbackList.push(feedbackData);

            localStorage.setItem("feedbackList", JSON.stringify(feedbackList));

            alert("Thank you! Your feedback has been saved.");

            feedbackForm.reset();
        });

    }

});