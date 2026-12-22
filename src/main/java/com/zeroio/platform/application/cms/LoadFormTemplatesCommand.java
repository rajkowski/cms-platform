/*
 * Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package com.zeroio.platform.application.cms;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.simisinc.platform.domain.model.cms.FormDefinition;
import com.simisinc.platform.domain.model.cms.FormField;

public class LoadFormTemplatesCommand {

  public static List<FormTemplate> loadAll() {
    List<FormTemplate> templates = new ArrayList<>();
    templates.add(new FormTemplate("contact-inquiry", "General", "Contact / Inquiry",
        "A flexible contact form for organizations of any size.",
        form("Contact / Inquiry", "contact-inquiry", "Contact us", "How can we help?", "Send Message",
            "Thank you for contacting us"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "What can we help with?", "inquiry-type", "select", true, null,
                options("general", "General inquiry", "services", "Services", "partnership", "Partnership",
                    "other", "Other")),
            field(5, "Message", "message", "textarea", true, "Tell us how we can help"))));

    templates.add(new FormTemplate("request-quote", "Sales", "Lead Generation / Request a Quote",
        "Collect qualified sales inquiries and project requirements.",
        form("Request a Quote", "request-quote", "Request a quote", "Tell us about your project and we will follow up.",
            "Request a Quote", "Your request is on its way"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Work Email", "work-email", "email", true, "you@company.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Company", "company", "text", false, "Company name"),
            field(5, "Service of Interest", "service", "select", true, null,
                options("consulting", "Consulting", "product", "Product", "service", "Service",
                    "other", "Other")),
            field(6, "Budget Range", "budget-range", "select", false, null,
                options("under-5k", "Under $5,000", "5k-15k", "$5,000-$15,000",
                    "15k-50k", "$15,000-$50,000", "50k-plus", "$50,000+", "unsure", "Not sure")),
            field(7, "Project Timeline", "project-timeline", "select", false, null,
                options("asap", "As soon as possible", "1-3-months", "1-3 months",
                    "3-6-months", "3-6 months", "exploring", "Just exploring")),
            field(8, "Project Details", "project-details", "textarea", true, "What would you like to accomplish?"))));

    templates.add(new FormTemplate("feedback-survey", "Feedback", "Feedback / Survey",
        "Gather customer experience feedback and improvement ideas.",
        form("Feedback / Survey", "feedback-survey", "Share your feedback",
            "Your perspective helps us improve.", "Submit Feedback", "Thank you for your feedback"),
        fields(
            field(1, "Name", "name", "text", false, "Your name"),
            field(2, "Email Address", "email-address", "email", false, "you@example.com"),
            field(3, "Feedback Topic", "feedback-topic", "select", true, null,
                options("service", "Service", "product", "Product", "website", "Website",
                    "staff", "Team member", "other", "Other")),
            field(4, "Overall Rating", "overall-rating", "select", true, null,
                options("excellent", "Excellent", "good", "Good", "average", "Average",
                    "poor", "Poor", "very-poor", "Very poor")),
            field(5, "Your Feedback", "feedback", "textarea", true, "What worked well and what could be better?"),
            field(6, "May we contact you?", "contact-permission", "checkbox", false, null))));

    templates.add(new FormTemplate("support-ticket", "Support", "Support / Ticket",
        "Open a support request with category, priority, and issue details.",
        form("Support Request", "support-ticket", "How can we help?", "Send our support team the details of your issue.",
            "Submit Request", "Your support request has been received"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Support Category", "support-category", "select", true, null,
                options("account", "Account access", "technical", "Technical issue",
                    "billing", "Billing", "question", "General question", "other", "Other")),
            field(5, "Priority", "priority", "select", true, null,
                options("low", "Low", "normal", "Normal", "high", "High", "urgent", "Urgent")),
            field(6, "Subject", "subject", "text", true, "Brief summary of the issue"),
            field(7, "Issue Details", "issue-details", "textarea", true,
                "Describe the issue and any steps already taken"))));

    templates.add(new FormTemplate("appointment-booking", "Scheduling", "Appointment / Booking",
        "Request an appointment with preferred date, time, and service.",
        form("Appointment Request", "appointment-booking", "Request an appointment",
            "Choose your preferences and our team will confirm availability.", "Request Appointment",
            "Your appointment request has been received"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", true, "(555) 555-5555"),
            field(4, "Service", "service", "select", true, null,
                options("consultation", "Consultation", "appointment", "Appointment",
                    "demo", "Demonstration", "other", "Other")),
            field(5, "Preferred Date", "preferred-date", "date", true, null),
            field(6, "Preferred Time", "preferred-time", "select", true, null,
                options("morning", "Morning", "afternoon", "Afternoon", "evening", "Evening",
                    "flexible", "Flexible")),
            field(7, "Additional Notes", "additional-notes", "textarea", false,
                "Anything we should know before the appointment?"))));

    templates.add(new FormTemplate("application", "Applications", "Application",
        "A general application for programs, memberships, roles, or opportunities.",
        form("Application", "application", "Apply", "Tell us about yourself and the opportunity that interests you.",
            "Submit Application", "Your application has been received"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Application Type", "application-type", "select", true, null,
                options("employment", "Employment", "membership", "Membership",
                    "volunteer", "Volunteer", "school", "School or program", "grant", "Grant", "other", "Other")),
            field(5, "Relevant Experience", "relevant-experience", "textarea", true,
                "Share relevant experience or qualifications"),
            field(6, "Why are you interested?", "motivation", "textarea", true, "Tell us why you would like to apply"),
            field(7, "Available Start Date", "available-start-date", "date", false, null),
            field(8, "Additional Information", "additional-information", "textarea", false, "Anything else we should know?"))));

    templates.add(new FormTemplate("church-ministry", "Organizations", "Church / Ministry Contact",
        "Help visitors request prayer, pastoral care, or connection information.",
        form("Church / Ministry Contact", "church-ministry-contact", "Connect with us",
            "Let us know how our team can support or connect with you.", "Send Request", "Thank you for reaching out"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "How can we help?", "care-type", "select", true, null,
                options("prayer", "Prayer request", "pastoral-care", "Pastoral care",
                    "new-here", "I am new here", "groups", "Groups and classes",
                    "volunteer", "Volunteering", "other", "Other")),
            field(5, "Message", "message", "textarea", true, "Share as much or as little as you prefer"))));

    templates.add(new FormTemplate("nonprofit-volunteer", "Organizations", "Nonprofit / Volunteer Inquiry",
        "Connect prospective volunteers and supporters with nonprofit opportunities.",
        form("Volunteer Inquiry", "volunteer-inquiry", "Get involved",
            "Tell us how you would like to support our work.", "Send Inquiry", "Thank you for your interest"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Interest", "interest", "select", true, null,
                options("volunteer", "Volunteer", "donate", "Make a donation",
                    "partner", "Community partnership", "board", "Board service", "other", "Other")),
            field(5, "Availability", "availability", "select", false, null,
                options("weekday", "Weekdays", "evening", "Evenings", "weekend", "Weekends",
                    "events", "Special events", "flexible", "Flexible")),
            field(6, "How would you like to help?", "message", "textarea", true,
                "Tell us about your interests, skills, or questions"))));

    templates.add(new FormTemplate("school-admissions", "Education", "School / Admissions Inquiry",
        "Collect admissions questions and prospective student information.",
        form("Admissions Inquiry", "admissions-inquiry", "Explore our school",
            "Tell us about your student and we will help with next steps.", "Send Inquiry",
            "Thank you for your interest in our school"),
        fields(
            field(1, "Parent or Guardian Name", "guardian-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Student Name", "student-name", "text", false, "Student's name"),
            field(5, "Grade Level", "grade-level", "select", false, null,
                options("preschool", "Preschool", "elementary", "Elementary", "middle", "Middle school",
                    "high-school", "High school", "other", "Other")),
            field(6, "Program of Interest", "program-interest", "select", false, null,
                options("admissions", "Admissions", "tour", "School tour", "financial-aid", "Financial aid",
                    "academics", "Academic programs", "other", "Other")),
            field(7, "Preferred Start Date", "preferred-start-date", "date", false, null),
            field(8, "Questions", "questions", "textarea", true, "How can our admissions team help?"))));

    templates.add(new FormTemplate("healthcare-inquiry", "Healthcare", "Healthcare / Patient Inquiry",
        "Route non-urgent patient questions and appointment preferences.",
        form("Patient Inquiry", "patient-inquiry", "Contact our team",
            "Use this form for non-urgent questions. Our team will contact you during business hours.",
            "Send Inquiry", "Thank you. Our team will follow up soon"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", true, "(555) 555-5555"),
            field(4, "Inquiry Type", "inquiry-type", "select", true, null,
                options("appointment", "Appointment request", "services", "Services",
                    "billing", "Billing question", "records", "Records request", "other", "Other")),
            field(5, "Preferred Date", "preferred-date", "date", false, null),
            field(6, "Preferred Time", "preferred-time", "select", false, null,
                options("morning", "Morning", "afternoon", "Afternoon", "flexible", "Flexible")),
            field(7, "Message", "message", "textarea", true,
                "Please do not include sensitive medical information"))));

    templates.add(new FormTemplate("real-estate-inquiry", "Property", "Real Estate / Property Inquiry",
        "Qualify buyer, seller, renter, and property-interest inquiries.",
        form("Property Inquiry", "property-inquiry", "Let's talk about your next move",
            "Share what you are looking for and our team will be in touch.", "Send Inquiry",
            "Thank you. A member of our team will contact you"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "I am interested in", "interest", "select", true, null,
                options("buying", "Buying", "selling", "Selling", "renting", "Renting",
                    "investing", "Investing", "other", "Other")),
            field(5, "Property or Location", "property-location", "text", false, "Property, neighborhood, or city"),
            field(6, "Budget Range", "budget-range", "text", false, "Your preferred range"),
            field(7, "Timeline", "timeline", "select", false, null,
                options("immediate", "Immediately", "1-3-months", "1-3 months",
                    "3-6-months", "3-6 months", "6-plus-months", "6+ months", "exploring", "Just exploring")),
            field(8, "Questions or Requirements", "message", "textarea", false, "Tell us what matters most"))));

    templates.add(new FormTemplate("professional-consultation", "Business", "Professional Services Consultation",
        "Start a consultation for legal, financial, creative, or other professional services.",
        form("Consultation Request", "consultation-request", "Request a consultation",
            "Tell us about your goals and we will help identify next steps.", "Request Consultation",
            "Thank you. We will be in touch soon"),
        fields(
            field(1, "Full Name", "full-name", "text", true, "Your name"),
            field(2, "Email Address", "email-address", "email", true, "you@example.com"),
            field(3, "Phone Number", "phone-number", "text", false, "(555) 555-5555"),
            field(4, "Company or Organization", "organization", "text", false, "Organization name"),
            field(5, "Service Needed", "service-needed", "select", true, null,
                options("consulting", "Consulting", "planning", "Planning", "assessment", "Assessment",
                    "ongoing-support", "Ongoing support", "other", "Other")),
            field(6, "Project Goals", "project-goals", "textarea", true, "What would you like help accomplishing?"),
            field(7, "Preferred Contact Method", "preferred-contact", "select", true, null,
                options("email", "Email", "phone", "Phone", "either", "Either")),
            field(8, "Timeline", "timeline", "select", false, null,
                options("asap", "As soon as possible", "1-month", "Within a month",
                    "1-3-months", "1-3 months", "exploring", "Just exploring")))));
    return templates;
  }

  public static FormTemplate load(String uniqueId) {
    for (FormTemplate template : loadAll()) {
      if (template.getUniqueId().equals(uniqueId)) {
        return template;
      }
    }
    return null;
  }

  private static FormDefinition form(String name, String uniqueId, String title, String subtitle, String buttonName,
      String successTitle) {
    FormDefinition form = new FormDefinition();
    form.setName(name);
    form.setUniqueId(uniqueId);
    form.setTitle(title);
    form.setSubtitle(subtitle);
    form.setButtonName(buttonName);
    form.setSuccessTitle(successTitle);
    form.setSuccessMessage("Your submission has been received.");
    form.setCheckForSpam(true);
    form.setEnabled(true);
    return form;
  }

  private static List<FormField> fields(FormField... fields) {
    return List.of(fields);
  }

  private static FormField field(long id, String label, String name, String type, boolean required, String placeholder) {
    return field(id, label, name, type, required, placeholder, null);
  }

  private static FormField field(long id, String label, String name, String type, boolean required, String placeholder,
      Map<String, String> options) {
    FormField field = new FormField();
    field.setId(-id);
    field.setLabel(label);
    field.setName(name);
    field.setType(type);
    field.setRequired(required);
    field.setPlaceholder(placeholder);
    field.setListOfOptions(options);
    return field;
  }

  private static Map<String, String> options(String... values) {
    Map<String, String> options = new LinkedHashMap<>();
    for (int index = 0; index < values.length; index += 2) {
      options.put(values[index], values[index + 1]);
    }
    return options;
  }
}
