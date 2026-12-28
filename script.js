let gallery = [];
let currentImage = 0;

function openPopup(car){

    if(car=="vios"){

        gallery=[
            "Images/vios1.jpg",
            "Images/vios2.jpg",
            "Images/vios3.jpg",
            "Images/vios4.jpg",
            "Images/vios5.jpg",
            "Images/vios6.jpg",
            "Images/vios7.jpg"
        ];

    }

    if(car=="xpander"){

        gallery=[
            "Images/xpander-actual-1.jpg",
            "Images/xpander-actual-2.jpg",
            "Images/xpander-actual-3.jpg",
            "Images/xpander-actual-4.jpg",
            "Images/xpander-actual-5.jpg",
            "Images/xpander-actual-6.jpg"
        ];

    }

    currentImage=0;

    document.getElementById("popupImage").src=gallery[currentImage];

    createThumbnails();

    document.getElementById("carPopup").style.display="flex";

}


function createThumbnails(){

    let container=document.getElementById("galleryThumbnails");

    if(!container){

        container=document.createElement("div");

        container.id="galleryThumbnails";

        container.style.display="flex";
        container.style.justifyContent="center";
        container.style.alignItems="center";
        container.style.gap="8px";
        container.style.marginTop="15px";
        container.style.flexWrap="wrap";
        container.style.maxWidth="900px";
        container.style.marginLeft="auto";
        container.style.marginRight="auto";

        document.getElementById("popupImage").parentElement.appendChild(container);

    }

    container.innerHTML="";

    gallery.forEach((image,index)=>{

        let thumbnail=document.createElement("img");

        thumbnail.src=image;

        thumbnail.style.width="75px";
        thumbnail.style.height="55px";
        thumbnail.style.objectFit="cover";
        thumbnail.style.borderRadius="6px";
        thumbnail.style.cursor="pointer";
        thumbnail.style.border="2px solid transparent";
        thumbnail.style.transition="0.2s";

        if(index===currentImage){

            thumbnail.style.border="2px solid #ffffff";
            thumbnail.style.opacity="1";

        }else{

            thumbnail.style.opacity="0.6";

        }

        thumbnail.onclick=function(){

            currentImage=index;

            document.getElementById("popupImage").src=gallery[currentImage];

            createThumbnails();

        };

        thumbnail.onmouseover=function(){

            thumbnail.style.opacity="1";

        };

        thumbnail.onmouseout=function(){

            if(index!==currentImage){

                thumbnail.style.opacity="0.6";

            }

        };

        container.appendChild(thumbnail);

    });

}


function changeImage(direction){

    currentImage+=direction;

    if(currentImage<0){

        currentImage=gallery.length-1;

    }

    if(currentImage>=gallery.length){

        currentImage=0;

    }

    document.getElementById("popupImage").src=gallery[currentImage];

    createThumbnails();

}


document.querySelector(".close").onclick=function(){

    document.getElementById("carPopup").style.display="none";

};


window.onclick=function(event){

    if(event.target==document.getElementById("carPopup")){

        document.getElementById("carPopup").style.display="none";

    }

};


const menuToggle =
    document.querySelector(".menu-toggle");

const nav =
    document.querySelector("nav");


if(menuToggle && nav){

    menuToggle.addEventListener("click", function(){

        nav.classList.toggle("active");

    });


    nav.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", function(){

            nav.classList.remove("active");

        });

    });

}

const faqs=document.querySelectorAll(".faq-question");


faqs.forEach(question=>{

    question.addEventListener("click",()=>{

        const item=question.parentElement;

        item.classList.toggle("active");

    });

});

/* ================================
   CUSTOMER REVIEWS
================================ */

const REVIEW_SUPABASE_URL = "https://ihfqzaavryfpckurahrf.supabase.co";
const REVIEW_SUPABASE_KEY = "sb_publishable_w2ifTQcvTlUrCUfCB2lALg_s1asxDsI";
const reviewDb = window.supabase.createClient(REVIEW_SUPABASE_URL, REVIEW_SUPABASE_KEY);
let activeReviewToken = null;

/* LOAD ONLY APPROVED REVIEWS */
async function loadReviews(){
    try{
        const {data,error}=await reviewDb
            .from("customer_reviews")
            .select("customer_name,rating,review_text,created_at")
            .eq("status","approved")
            .order("created_at",{ascending:false});
        if(error) throw error;
        displayReviews((data||[]).map(r=>({
            name:r.customer_name,
            rating:r.rating,
            review:r.review_text,
            date:r.created_at
        })));
    }catch(error){
        console.error("Error loading approved reviews:",error);
    }
}

/* DISPLAY REVIEWS — preserves the existing cards, see-more and all-reviews modal */
function displayReviews(reviews){
    const container=document.getElementById("reviewList");
    const allReviewsContainer=document.getElementById("allReviewList");
    const viewAllButton=document.getElementById("viewAllReviewsBtn");
    if(!container)return;
    container.innerHTML="";
    if(allReviewsContainer)allReviewsContainer.innerHTML="";
    if(!reviews.length){
        updateReviewSummary([]);
        if(viewAllButton)viewAllButton.style.display="none";
        return;
    }
    reviews.forEach(review=>{
        const rating=Math.min(5,Math.max(1,Number(review.rating)));
        const stars="★".repeat(rating)+"☆".repeat(5-rating);
        const date=review.date?new Date(review.date).toLocaleDateString("en-PH",{year:"numeric",month:"short",day:"numeric"}):"";
        const reviewHTML=`
            <div class="review-stars">${stars}</div>
            <h4>${escapeHTML(review.name)}</h4>
            <div class="verified-rental">✓ Verified Rental</div>
            <p class="review-text review-text-collapsed">${escapeHTML(review.review)}</p>
            <button type="button" class="see-more-review">See more</button>
            <small>${date}</small>`;
        const card=document.createElement("div");
        card.className="review-card";
        card.innerHTML=reviewHTML;
        container.appendChild(card);
        if(allReviewsContainer){
            const allCard=document.createElement("div");
            allCard.className="review-card";
            allCard.innerHTML=reviewHTML;
            allReviewsContainer.appendChild(allCard);
        }
    });
    if(viewAllButton)viewAllButton.style.display=reviews.length>6?"block":"none";
    updateReviewSummary(reviews);
    requestAnimationFrame(()=>{
        document.querySelectorAll("#reviewList .review-card").forEach(card=>{
            const reviewText=card.querySelector(".review-text");
            const seeMoreButton=card.querySelector(".see-more-review");
            if(!reviewText||!seeMoreButton)return;
            card.classList.toggle("has-long-review",reviewText.scrollHeight>reviewText.clientHeight+2);
        });
    });
}

function updateReviewSummary(reviews){
    const ratingElement=document.getElementById("averageRating");
    const starsElement=document.getElementById("averageStars");
    const countElement=document.getElementById("reviewCount");
    if(!ratingElement||!starsElement||!countElement)return;
    if(!reviews.length){
        ratingElement.textContent="0.0";
        starsElement.textContent="☆☆☆☆☆";
        starsElement.setAttribute("aria-label","No reviews yet");
        countElement.textContent="0";
        return;
    }
    const average=reviews.reduce((sum,r)=>sum+Number(r.rating),0)/reviews.length;
    ratingElement.textContent=average.toFixed(1);
    const rounded=Math.round(average);
    starsElement.textContent="★".repeat(rounded)+"☆".repeat(5-rounded);
    starsElement.setAttribute("aria-label",average.toFixed(1)+" out of 5 stars");
    countElement.textContent=String(reviews.length);
}

function escapeHTML(text){
    const div=document.createElement("div");
    div.textContent=text??"";
    return div.innerHTML;
}

/* PRIVATE RENTER REVIEW FORM */
function openReviewForm(){
    const formWrap=document.getElementById("reviewFormWrap");
    if(!formWrap)return;
    formWrap.style.display="flex";
    formWrap.setAttribute("aria-hidden","false");
}
function closeReviewForm(){
    const formWrap=document.getElementById("reviewFormWrap");
    if(!formWrap)return;
    formWrap.style.display="none";
    formWrap.setAttribute("aria-hidden","true");
}

function checkReviewLink(){
    const match=window.location.hash.match(/^#review=([a-f0-9]{64})$/i);
    const formWrap=document.getElementById("reviewFormWrap");
    if(!match){
        if(formWrap){formWrap.style.display="none";formWrap.setAttribute("aria-hidden","true");}
        return;
    }
    activeReviewToken=match[1].toLowerCase();
    const nameInput=document.getElementById("reviewName");
    if(nameInput){
        nameInput.required=false;
        nameInput.value="";
        const label=document.querySelector('label[for="reviewName"]');
        if(label)label.style.display="none";
        nameInput.style.display="none";
    }
    const message=document.getElementById("reviewFormMessage");
    if(message){
        message.textContent="Private renter invitation detected. Your booking name will be verified automatically.";
        message.style.display="block";
    }
    openReviewForm();
}

const reviewForm=document.getElementById("reviewForm");
const reviewFormMessage=document.getElementById("reviewFormMessage");
if(reviewForm){
    reviewForm.addEventListener("submit",async function(event){
        event.preventDefault();
        const rating=Number(document.getElementById("reviewRating")?.value);
        const review=document.getElementById("reviewText")?.value.trim()||"";
        const publishConsent=!!document.getElementById("reviewPublishConsent")?.checked;
        const submitButton=reviewForm.querySelector(".submit-review-btn");
        if(!activeReviewToken){
            if(reviewFormMessage){reviewFormMessage.textContent="A valid private renter invitation is required.";reviewFormMessage.style.display="block";}
            return;
        }
        if(rating<1||rating>5||review.length<3||review.length>1000){
            if(reviewFormMessage){reviewFormMessage.textContent="Please select a rating and enter a review between 3 and 1,000 characters.";reviewFormMessage.style.display="block";}
            return;
        }
        if(submitButton){submitButton.disabled=true;submitButton.textContent="Submitting...";}
        if(reviewFormMessage){reviewFormMessage.textContent="Submitting your review...";reviewFormMessage.style.display="block";}
        try{
            const {error}=await reviewDb.rpc("submit_customer_review",{
                p_token:activeReviewToken,
                p_rating:rating,
                p_review_text:review,
                p_consent_to_publish:publishConsent
            });
            if(error)throw error;
            if(reviewFormMessage)reviewFormMessage.textContent="Thank you! Your verified review has been submitted for approval.";
            reviewForm.reset();
            const ratingInput=document.getElementById("reviewRating");
            if(ratingInput)ratingInput.value="5";
            document.querySelectorAll(".rating-picker button").forEach(button=>button.classList.remove("selected"));
            activeReviewToken=null;
            history.replaceState(null,"",window.location.pathname+window.location.search+"#reviews");
            setTimeout(closeReviewForm,3000);
        }catch(error){
            console.error("Review submission failed:",error);
            if(reviewFormMessage)reviewFormMessage.textContent=error.message||"Could not submit your review. Please check your invitation link.";
        }finally{
            if(submitButton){submitButton.disabled=false;submitButton.textContent="Submit Review";}
        }
    });
}

/* STAR RATING */
document.querySelectorAll(".rating-picker button").forEach(button=>{
    button.addEventListener("click",function(){
        const rating=Number(this.dataset.rating);
        const ratingInput=document.getElementById("reviewRating");
        if(ratingInput)ratingInput.value=String(rating);
        document.querySelectorAll(".rating-picker button").forEach(star=>{
            star.classList.toggle("selected",Number(star.dataset.rating)<=rating);
        });
    });
});

/* CLOSE FORM WHEN CLICKING OUTSIDE */
const reviewFormWrap=document.getElementById("reviewFormWrap");
if(reviewFormWrap){
    reviewFormWrap.addEventListener("click",event=>{
        if(event.target===reviewFormWrap)closeReviewForm();
    });
}

/* Initialize after page markup is available */
document.addEventListener("DOMContentLoaded",()=>{
    loadReviews();
    checkReviewLink();
});

/* ================================
   ALL REVIEWS MODAL
================================ */

const viewAllReviewsBtn =
    document.getElementById(
        "viewAllReviewsBtn"
    );

const allReviewsModal =
    document.getElementById(
        "allReviewsModal"
    );

const allReviewsClose =
    document.querySelector(
        ".all-reviews-close"
    );


if(viewAllReviewsBtn && allReviewsModal){

    viewAllReviewsBtn.addEventListener(
        "click",
        function(){

            allReviewsModal.style.display =
                "flex";

            allReviewsModal.setAttribute(
                "aria-hidden",
                "false"
            );

        }
    );

}


function closeAllReviews(){

    if(!allReviewsModal) return;

    allReviewsModal.style.display =
        "none";

    allReviewsModal.setAttribute(
        "aria-hidden",
        "true"
    );

}


if(allReviewsClose){

    allReviewsClose.addEventListener(
        "click",
        closeAllReviews
    );

}


if(allReviewsModal){

    allReviewsModal.addEventListener(
        "click",
        function(event){

            if(
                event.target ===
                allReviewsModal
            ){

                closeAllReviews();

            }

        }
    );

}

/* =================================
   MOBILE REVIEW SEE MORE / SEE LESS
================================= */

document.addEventListener(
    "click",
    function(event){

        const button =
            event.target.closest(
                ".see-more-review"
            );

        if(!button) return;


        const reviewCard =
            button.closest(
                ".review-card"
            );

        if(!reviewCard) return;


        const reviewText =
            reviewCard.querySelector(
                ".review-text"
            );

        if(!reviewText) return;


        reviewText.classList.toggle(
            "expanded"
        );


        button.textContent =
            reviewText.classList.contains(
                "expanded"
            )
                ? "See less"
                : "See more";

    }
);
