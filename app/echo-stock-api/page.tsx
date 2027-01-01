import { ArticlePage } from '@/components/article-page';
import { Gist } from '@/components/gist';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/echo-stock-api',
  title: 'Build a Go RESTful stock API with the Echo framework',
  description: 'Create a fast stocks API in Go using the Echo web framework.',
  type: 'article',
  canonical: 'https://medium.com/better-programming/intro-77f65f73f6d3',
});

export default function EchoStockApi() {
  return (
    <ArticlePage
      title="Build a Go RESTful stock API with the Echo framework"
      lede="Create a fast stocks API in Go using the Echo web framework"
      meta="2020-07-29 · 4 min read"
      origin={<>Originally published in Better Programming on <a href="https://medium.com/better-programming/intro-77f65f73f6d3">Medium</a></>}
      figure="ticker"
      hint="ticker · press a key"
    >
      <p>This article describes how to build a Golang restful API with an <a href="https://echo.labstack.com/">Echo</a> framework that returns stock data from Yahoo Finance</p>
      <figure><img src="/images/articles/echo/echo-server.png" alt="Echo server" loading="lazy" /><figcaption>Echo Server</figcaption></figure>
      <h2>Echo Framework</h2>
      <blockquote>
        <p>Fast and unfancy HTTP server framework for Go (Golang). Up to 10x faster than the rest.</p>
        <p>— Echo</p>
      </blockquote>
      <p>Echo makes it quite simple to build web applications and Restful APIs. If you have a Python background you might find the framework similar to Flask. Echo does not come with batteries included, there’s no skeleton generator like Django, and no one structures your application but you!</p>
      <h2>Web Application Structure</h2>
      <p>First, you need to think about the folders and file structure for your project. I want to follow MVC architecture, so we should have models, views and controllers. For this Restful API example, we won’t need views or models.</p>
      <p>I will follow the following structure for my folder:</p>
      <pre><code>{`— controllers
— server.go`}</code></pre>
      <h2>server.go</h2>
      <p>This is the entry point of your application. You can rename it but this file should be the main package for your application.</p>
      <p>In Go programming, packages are important. Go programs only can start at the main package (<code>package main</code>):</p>
      <Gist file="echo-main" name="server.go" id="BetterProgramming/f99ebbc60b163ab531634ad4a46e11c4" />
      <p><code>server.go</code> should include the main function (<code>func main</code>) which is the entry point of the Go program. I imported two packages to <code>server.go</code>:</p>
      <ul>
        <li><code>github.com/labstack/echo</code>: echo package is to use echo framework</li>
        <li><code>github.com/labstack/echo/middleware</code>: sub-package from echo for middleware.</li>
      </ul>
      <p>In the main function I initialized the <code>echo</code> object with the following:</p>
      <pre><code>{`e := echo.New()`}</code></pre>
      <p>The following code is using middleware in our application. I’m using three middlewares:</p>
      <Gist file="echo-middleware" name="server.go" id="BetterProgramming/117928a9cdfcfa63046ceb437365573e" />
      <p>Recover middleware recovers from panics anywhere in the chain, prints stack trace, and handles the control to the centralized <code>HTTPErrorHandler</code>.</p>
      <ul>
        <li>Logger is for the server log.</li>
        <li>CORS gives web servers cross-domain access controls, which enables secure cross-domain data transfers.</li>
      </ul>
      <p>I started the echo web server on port 8000. (You can choose any port you prefer that is open) I also wrap the start functionality in a logger to catch any fatal errors.</p>
      <pre><code>{`e.Logger.Fatal(e.Start(":8000"))`}</code></pre>
      <p>Now, the app is running on <code>localhost:8000</code> and <code>0.0.0.0:8000</code>. But you might not see anything because you don’t have a handler method to manage the request.</p>
      <p>Let just create a handler method in <code>server.go</code>:</p>
      <Gist file="echo-handler" name="server.go" id="BetterProgramming/691a132fad2a566dddb3232bc3443e83" />
      <p>Now, if you go to <code>localhost:8000</code>, you will see the HTML page with “Hello, Word.”</p>
      <p>After that, I’ll create one controller for the application. This controller is for scraping stock data from Yahoo Finance. Echo does not need you to create separate files for handlers. However, putting every handler method in one file is messy and won’t be maintainable in the long run. We want a centralized location for our functions and tests. This is a style guide adopted by most Go developers to produce clean and maintainable code, making programs more modular makes them easier for the next developer to read.</p>
      <p>I start by creating a new package for the controllers called <code>controllers</code>. Let’s create the <code>price.go</code> rest controller file under controllers.</p>
      <pre><code>{`controllers
  | price.go`}</code></pre>
      <p>You may see some extra code for stream recovery in this file. I don’t want to cover too much detail as to why I implement this but I found a helpful explanation from Aldo Giambelluca as to why it’s important:</p>
      <blockquote>
        <p>Think about the io.ReadCloser as a tap: You can get the water, but once it’s out it’s out.</p>
        <p>— Aldo Giambelluca, <a href="https://medium.com/@xoen/golang-read-from-an-io-readwriter-without-loosing-its-content-2c6911805361">Golang: Read from an io.ReadWriter without losing its content</a></p>
      </blockquote>
      <h2>price.go</h2>
      <Gist file="echo-price" name="price.go" id="BetterProgramming/07f2b6510bac17275f37755114270db2" />
      <p>Now we can use the <code>price controller</code> method in <code>server.go</code> as follows:</p>
      <Gist file="echo-server" name="server.go" id="BetterProgramming/cddc464222de5f7a0783209da5deb0c3" />
      <p>In the Echo framework, there’s a separate structure for each controller. You cannot create a method with the same name throughout the whole package.</p>
      <h2>Demo</h2>
      <p>I used Postman for the demo but you are welcome to use any tool to send over a HTTP Request with JSON data in the body.</p>
      <p>We begin by running the server:</p>
      <pre><code>{`go run server.go`}</code></pre>
      <figure><img src="/images/articles/echo/echo-server.png" alt="Terminal output showing the Echo server starting" loading="lazy" /><figcaption>Starting the Echo Server</figcaption></figure>
      <p>Then we create a request in <code>Postman</code>. In our code we created <code>ticker:name</code> as our key-value pair for the request body. Here are some example bodies:</p>
      <pre><code>{`## Amazon ticker
{
  "ticker" : "AMZN"
}

## Apple ticker
{
  "ticker" : "AAPL"
}

## Tesla ticker
{
  "ticker" : "TSLA"
}`}</code></pre>
      <figure><video src="/images/articles/echo/postman-demo.mp4" poster="/images/articles/echo/postman-demo-poster.png" autoPlay muted loop playsInline aria-label="Postman sending a ticker request and receiving stock price data"></video><figcaption>Yay!</figcaption></figure>
      <h2>Conclusion</h2>
      <p>We created a Rest API in Echo using MVC architecture!</p>
      <p>We now understand why we organize our files in a certain structure — to increase readability and maintainability for other developers. We also understand how to create other endpoints on our server with more modular code.</p>
      <p>To see the source code of the project you can visit my <a href="https://github.com/imthaghost/stockapi">Github repo</a>.</p>
      <p>I hope this will help you to build fun projects!</p>
    </ArticlePage>
  );
}
