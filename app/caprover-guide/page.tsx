import { ArticlePage } from '@/components/article-page';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/caprover-guide',
  title: 'CapRover: the definitive guide',
  description: 'Set up CapRover on a droplet or your own VPS, deploy apps, monitor them and scale out with clustering.',
  type: 'article',
  canonical: 'https://medium.com/swlh/caprover-the-definitive-guide-90076405aae4',
});

export default function CaproverGuide() {
  return (
    <ArticlePage
      title="CapRover: the definitive guide"
      lede="For everyone who doesn’t like spending hours and days configuring a server or setting up production deployments"
      meta="2020-07-17 · 17 min read"
      origin={<>Written with Ben. Originally published in The Startup on <a href="https://medium.com/swlh/caprover-the-definitive-guide-90076405aae4">Medium</a></>}
      figure="crane"
      hint="crane · hoist an app"
    >
      <p>This article is intended for everyone who does not like spending hours and days configuring a server. We write the article with intent to inform people who are wanting to develop their own production ready servers with very little costs. We cover CapRover fundamentals as well as some advanced topics. This article is full of cross-references — sometimes forward — to related material.</p>
      <h2 id="why-caprover">Why CapRover</h2>
      <p>CapRover is a tool for a [web] developer who does not like spending hours and days setting up a server, build tools, sending code to server, build it, get an SSL certificate, install it, update NGINX over and over again. For developer who uses expensive services like Heroku, Microsoft Azure, etc using CapRover will allow you to reduce your runtime costs exponentially. Heroku charges $25/month for their 1GB instance, the same server is $5 on Vultr and Digital Ocean! CapRover is simple enough for non-developers to configure MySQL, MongoDB and etc on their server by selecting from a drop down and clicking on install! The best part about CapRover is the price to pay, completely nothing! (Be kind and make donations)</p>
      <h2 id="caprover-vs-heroku">CapRover vs Heroku</h2>
      <figure><img src="/images/articles/caprover/03.png" alt="CapRover and Heroku logos side by side" loading="lazy" /></figure>
      <p>With Heroku your apps run inside containers in a fully managed runtime environment. Heroku handles everything critical for production: configuration, orchestration, load balancing, fail-overs, logging, security, and more. This is not ideal if you want to have complete control and customization of your production server.</p>
      <figure><img src="/images/articles/caprover/04.png" alt="Heroku performance dyno pricing table" loading="lazy" /><figcaption>Heroku “Performance” server pricing</figcaption></figure>
      <p>Since Heroku handles all of the critical components it comes with a price. To get anything close to the same performance as a Digital Ocean Droplet or SSD Nodes Server configured with CapRover. Heroku’s price exponentially increases to $250 and up per month!</p>
      <h3>Trade offs</h3>
      <p>When deciding between rolling your own PaaS or using an existing one like Heroku, there are a few trade offs that you have to consider</p>
      <h3>Pros</h3>
      <ul>
        <li>Upfront visible costs (Free to use)</li>
        <li>You control everything</li>
        <li>Built in load balancer</li>
        <li>Easy and simple to setup and use</li>
        <li>Open source, you can make the changes that you might want to see in PaaS</li>
        <li>Can be used on any cloud provider</li>
      </ul>
      <h3>Cons</h3>
      <ul>
        <li>Pay for hosting</li>
        <li>Upfront costs can be more expensive than pay as you go</li>
        <li>More manual management the more that your application grows</li>
        <li>Scalability</li>
        <li>Single point of failure</li>
        <li>Less features than Heroku</li>
        <li>No support</li>
      </ul>
      <h2 id="install">CapRover Install</h2>
      <p>When you go to install CapRover, you have a few options on the platform that you are choosing to host it with.</p>
      <p>If you want to try to get a server up running as fast as possible, look no further than Digital Ocean, with their one click droplet that will have you running CapRover in minutes. Click <a href="#easy-way">here</a> for CapRover the Easy Way or scroll down.</p>
      <p>If you want to bring CapRover to a VPS that you already own, or want something cheaper than Digital Ocean, click <a href="#custom-vps">here</a> for CapRover Setup with Custom VPS (The hard way) or scroll down.</p>
      <h2 id="easy-way">CapRover the Easy Way</h2>
      <p>The easiest way for you to get CapRover working is through a Digital Ocean droplet. If you do not already have a Digital Ocean account, you can sign up for one <a href="https://m.do.co/c/1269ceeebcce">here</a>. You can bring a domain from any registrar, but for the sake of this tutorial we are going to be using a domain registered with NameCheap. If you don’t have a domain go purchase one! You should have a domain, a Digital Ocean account now let’s get started!</p>
      <h3>Droplet Configuration</h3>
      <figure><img src="/images/articles/caprover/05.png" alt="CapRover one-click app on the Digital Ocean marketplace" loading="lazy" /></figure>
      <p>The first thing that we are going to need to do is create a Droplet that is already per-configured with CapRover installed. You can find a link to this Droplet <a href="https://marketplace.digitalocean.com/apps/caprover">here</a>.</p>
      <figure><img src="/images/articles/caprover/06.png" alt="Digital Ocean plan picker with the 2GB droplet selected" loading="lazy" /><figcaption>2GB Droplet</figcaption></figure>
      <p>For setup, I would recommend using the Droplet that has 2GB of ram and 1 CPU. This allows for a bit of headroom for the applications that you will be running on your PaaS. You can always upgrade this later through Digital Ocean if you need more space!</p>
      <figure><img src="/images/articles/caprover/07.png" alt="Digital Ocean datacenter picker with New York selected" loading="lazy" /><figcaption>New York Droplet Location</figcaption></figure>
      <p>For location, you can honestly chose wherever you want. If you want latency between you and the server to be as low as possible, choose the region that is closest to you. In this tutorial, we are going to choose New York region 1.</p>
      <figure><img src="/images/articles/caprover/08.png" alt="Digital Ocean authentication options with SSH keys selected" loading="lazy" /><figcaption>SSH Key Authentication</figcaption></figure>
      <p>For authentication, I would recommend using a SSH key to simplify future processes as well as make authentication to your server more secure. You can follow the instructions on Digital Ocean to create or add an existing SSH key.</p>
      <p>You should now be ready to create your droplet! It may take a minute to get everything setup. Once the droplet is created, you are going to want to take note of the IP because you are going to be needed it to connect with the CapRover CLI and to point your domain to it.</p>
      <p><a href="#general-configuration">Now that you have setup a droplet with CapRover installed, skip down to “General Configuration” for next steps.</a></p>
      <h2 id="custom-vps">CapRover Setup With Custom VPS (The hard way)</h2>
      <p>If you are a more advanced developer and want to get CapRover working through your own VPS here are some general instructions.</p>
      <h3>SSD Nodes Account</h3>
      <p>In this example we will be using <a href="https://www.ssdnodes.com/">SSD Nodes</a> as our VPS. SSD Nodes is a virtual private server for developers and businesses that need fully virtualized hardware for maximum flexibility and speed. If you do not already have a SSD Nodes account, get one today by signing up for one <a href="https://www.ssdnodes.com/manage/aff.php">here</a>. Once we have purchased our own SSD Nodes server and the server is ready for use we should see the name of our server and location in our dashboard under <strong>My Active Servers</strong>.</p>
      <figure><img src="/images/articles/caprover/09.png" alt="SSD Nodes dashboard listing active servers" loading="lazy" /><figcaption>My active servers</figcaption></figure>
      <h3>VPS Configuration</h3>
      <p>Now that we have our domain properly configured, let’s start configuring our VPS! To begin we are going to want to SSH into our server and do some quick installations. We can SSH into our SSD Nodes server with the machine’s external IP, username and machine password found in the control panel.</p>
      <p>In our example we will be using the external IP address <em>167.99.144.94</em> and username <em>root.</em></p>
      <pre><code>{`$ ssh root@167.99.144.94`}</code></pre>
      <p>You will be prompt with entering the machine password, after entering your machine password, voilà you have an open shell on your VPS and are ready for installation commands. Click <a href="https://blog.ssdnodes.com/blog/connecting-vps-ssh-security/">here</a> for extra functionality and troubleshooting about connecting to your SSD Nodes server via SSH.</p>
      <p>Now inside our shell connecting us to our VPS we need to install Docker and CapRover. Since SSD Nodes uses Ubuntu we are going to follower the <a href="https://docs.docker.com/engine/install/ubuntu/#installation-methods">Docker Setup Guide</a> for installing Docker on Ubuntu.</p>
      <p>First, update the apt package index and install packages to allow apt to use a repository over HTTPS:</p>
      <pre><code>{`$ sudo apt-get update
$ sudo apt-get install \\
    apt-transport-https \\
    ca-certificates \\
    curl \\
    gnupg-agent \\
    software-properties-common`}</code></pre>
      <p>Second, add Dockers official GPG key:</p>
      <pre><code>{`$ curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo apt-key add -`}</code></pre>
      <p>Finally, install Docker Engine</p>
      <pre><code>{`$ sudo apt-get update
$ sudo apt-get install docker-ce docker-ce-cli containerd.io`}</code></pre>
      <p>Once you have Docker installed installing CapRover is as simple as one command:</p>
      <pre><code>{`$ docker run -p 80:80 -p 443:443 -p 3000:3000 -v /var/run/docker.sock:/var/run/docker.sock -v /captain:/captain caprover/caprover`}</code></pre>
      <p><a href="#general-configuration">Now that you have setup a VPS with CapRover installed, skip down to “General Configuration” for next steps.</a></p>
      <h2 id="general-configuration">General Configuration</h2>
      <p>Now that you have either setup CapRover through a droplet or manually through a VPS, we are able to do configuration that doesn’t care about the platform you set it up with.</p>
      <h3>Custom Domain Configuration</h3>
      <p>We are going to setup our own domain to point to our server. First, we are going to get our server’s external IP address as mentioned previously. You can generally find the IP address for your server in your providers control panel. In this example we’ll use the external IP address <em>167.99.144.94</em> from our SSD Nodes control panel.</p>
      <figure><img src="/images/articles/caprover/10.png" alt="Control panel showing the server’s primary IP address" loading="lazy" /><figcaption>Primary IP is the same as “External IP”</figcaption></figure>
      <p>Next, we are going to want to login to our domain registrar’s website. Once you are logged in, you are going to locate the DNS management panel, every site is a little different so below we’ve linked the corresponding documentation of the most the common sites for managing domain records.</p>
      <ul>
        <li><a href="https://support.cloudflare.com/hc/en-us/articles/360019093151-Managing-DNS-records-in-Cloudflare">Cloudflare</a></li>
        <li><a href="https://ca.godaddy.com/help/add-an-a-record-19238">GoDaddy</a></li>
        <li><a href="https://www.namecheap.com/support/knowledgebase/article.aspx/319/2237/how-can-i-set-up-an-a-address-record-for-my-domain">NameCheap</a></li>
      </ul>
      <p>Once located, you are going to want to add an <em>A record</em> pointing a subdomain wildcard <code>*.dev</code> to your servers external IP address. Since we are using the IP address 167.99.144.94 as our servers external IP address our A record should look like this:</p>
      <figure><img src="/images/articles/caprover/11.png" alt="DNS panel with an A record for *.dev pointing to the server IP" loading="lazy" /></figure>
      <p>The type of record is an <em>A Record.</em> The Host is <code>*.dev</code> (which is a subdomain wildcard). The value that this subdomain wildcard points to is the external IP address of our VPS, and the TTL can be which ever your preference is in this case it defaults to <em>automatic</em>.</p>
      <pre><code>{`Type:      Host:   Value:          TTL:
A Record   *.dev   167.99.144.94   Automatic`}</code></pre>
      <p>Once you are done here, you are able to move on to the next section as you will no longer need to be messing with DNS configurations.</p>
      <h3>CapRover CLI</h3>
      <p>You will need to have Node installed on your local machine so that we are able to access NPM and install the CapRover CLI. You can install Node <a href="https://nodejs.org/en/">here</a>.</p>
      <p>Once you have Node installed you are able to install the CapRover CLI with the following command.</p>
      <pre><code>{`$ npm i -g caprover`}</code></pre>
      <p>Now that you have the CapRover CLI installed, you need to setup the server that we created in the earlier steps. To do this, run the following command.</p>
      <pre><code>{`$ caprover serversetup`}</code></pre>
      <p>This will guide you through a multi step process that will allow you to configure the server. Please make sure to use a <strong>secure password.</strong></p>
      <figure><img src="/images/articles/caprover/12.png" alt="Terminal running caprover serversetup" loading="lazy" /><figcaption>caprover serversetup</figcaption></figure>
      <h3>Logging into CapRover</h3>
      <p>At this point, everything should be up and running and your domain should be pointed to the server we created and therefor the CapRover Server. You should now be able to log in using a custom domain for the first time!</p>
      <p>Go to <code>https://captain.dev.YOURDOMIN.TLD</code> and login with the password that you used during CLI server setup. This should now bring you to a dashboard page! Congrats, you have now successfully setup your own CapRover. The one thing I would recommend before you do anything else is to update CapRover to the latest version under the "Settings" tab because the version installed is usually outdated.</p>
      <h2 id="deployment">Deployment</h2>
      <p>At this point we have CapRover installed on our Droplet or VPS, we have our custom domain pointing to our server. So now the final step is to configure our application to run on our server. The easiest way to go about this is with GitHub and Docker!</p>
      <h3>App Creation</h3>
      <p>First we are going to head over to our Captain Dashboard and create an app. We are going to give it a name and check off any boxes that may apply to our app, such as “Has Persistent Data” if your application has well…any persistent data.</p>
      <figure><img src="/images/articles/caprover/13.png" alt="CapRover dashboard form for creating a new app" loading="lazy" /></figure>
      <h3>Definition Files</h3>
      <p>Now that we have our app created, we have to add a Definition file or Dockerfile. Definition files help CapRover understand the key components of your application for deployment, and a Dockerfile can do the same.</p>
      <h3>Captain Definition File</h3>
      <p>One method of deploying to CapRover is using <code>captain-definition</code> file that sits at the root of your project. In case of Node app, it sits next to <em>package.json</em>, or <em>requirements.txt</em> for Python app. It's a simple JSON like this:</p>
      <pre><code>{`{
  "schemaVersion": 2,
  "templateId": "node/8.7.0"
}`}</code></pre>
      <p><code>schemaVersion</code> is <strong>always</strong> 2. And <code>templateId</code> is the piece which defines the foundation you need in order to run your app. It is in <code>LANGUAGE/VERSION</code> format. LANGUAGE can be one of these: <code>node</code>, <code>php</code>, <code>python-django</code>, <code>ruby-rack</code>, <code>golang</code>.</p>
      <h3>Dockerfile</h3>
      <p>We are not going to go in depth on Docker, but to learn more information about how to <em>Dockerize</em> your application visit <a href="https://docs.docker.com/">here</a>. In the case you do containerize your application CapRover will automatically recognize your Dockerfile and use it for deployment! Example of a Dockerfile can be seen here.</p>
      <figure><img src="/images/articles/caprover/14.png" alt="Example Dockerfile for a Go application" loading="lazy" /><figcaption>Golang Dockerfile</figcaption></figure>
      <h3>CapRover CLI Deployment</h3>
      <p>Now that we have everything we need configured. This method is perhaps the most convenient method to deploy. To do this simply run <code>caprover deploy</code> in your git repo on your <em>local machine</em> and follow the steps. When you run <code>caprover deploy</code>, the current <em>git commit</em> will be sent over to your server. This is the best method as it's the only method that reports potential build failures to you. Note if you have ran this command previously you can skip the deploy questions with the <code>default</code> option.</p>
      <figure><video src="/images/articles/caprover/15.mp4" poster="/images/articles/caprover/15-poster.png" autoPlay muted loop playsInline aria-label="Terminal running caprover deploy"></video><figcaption>Deploying an application manually</figcaption></figure>
      <h3>GitHub Deploy on Push</h3>
      <p>This way of doing deployment takes a bit of manual effort up front, but then you should never have to touch your CapRover application again unless you need to change settings. This method automatically triggers a build with a <em>captain-definition</em> or <em>Dockerfile</em> when you push your code to a specific branch (like master or staging or release or etc).</p>
      <p>To enable this, you are going to want to go to the “<em>Deployment</em>” tab within your app, and then scroll down to Method 3. Here, you are going to want to fill out the repository that you want to build from automatically, the branch that you want to build from, and your GitHub credentials or SSH key. Then, you want to refresh your CapRover page, log back in, and once you go back to your app you should see a URL that we will use as a webhook.</p>
      <figure><img src="/images/articles/caprover/16.png" alt="CapRover deployment tab showing the generated webhook URL" loading="lazy" /><figcaption>This is what you should see after a refresh. The URL is the webhook.</figcaption></figure>
      <figure><img src="/images/articles/caprover/17.png" alt="GitHub form for adding a new webhook" loading="lazy" /><figcaption>Creating a new webhook on GitHub</figcaption></figure>
      <p>Next, we are going to want to add the webhook that we just added. To do this, you are going to want to go to the following URL. <code>https://github.com/{'<'}username{'>'}/{'<'}repository{'>'}/settings/hooks</code>, putting in your GitHub username and repository accordingly. Then, click on “Add webhook” and enter your password. Finally, take the webhook URL that we generated on our CapRover app and paste it into the “Payload URL” box.</p>
      <p>Click on “<em>Add webhook</em>”, and next time you push to the branch you specified your application should build!</p>
      <h2 id="app-settings">CapRover App Configuration Settings</h2>
      <p>You may be wondering what all the different settings in an app can do, and this is just a quick and simple rundown of what each setting should do and if you should enable it. For more in-depth information, visit the docs <a href="https://caprover.com/docs/app-configuration.html">here</a>.</p>
      <h3>HTTP Settings Tab</h3>
      <p><strong>Do not expose as webapp — </strong>If your application is internal and does not need a forward facing interface, you can enable this. This is useful for databases and other internal applications.</p>
      <p><strong>Enable HTTPS — </strong>Once you are sure your application works, I would recommend turning this on for all of your forward facing applications.</p>
      <p><strong>Connect New Domain — </strong>If you do not want to use your {'<'}app{'>'}.dev.domain.tld domain for your application, you are able to setup a custom domain. All you need to do is point the root of the domain you want to connect to the IP of your CapRover server, and then click “Connect New Domain”. You should now be able to visit your shiny new domain and it will be pointed directly to your app!</p>
      <p><strong>Edit Default Nginx Configurations — </strong>Only touch these if you really know what you are doing. You shouldn’t need to for day to day use.</p>
      <p><strong>Container HTTP Port — </strong>You want to change this to be whatever port you have exposed on your container, or the port that your application is running on. For example, the port that node apps usually run on is port 3000, so you would want to change the port from 80 to 3000 in that case. Forgetting to change this will make it so that your application does not run!</p>
      <p><strong>Force HTTPS through redirects — </strong>Forces all traffic to be HTTPS. If you have https enabled on the app, I would recommend enabling this if your entire site is already HTTPS just to make sure.</p>
      <p><strong>Web socket Support — </strong>Enable this if your application contains web sockets. It changes some NGINX settings under the hood that will allow for it.</p>
      <p><strong>HTTP Basic Auth — </strong>If your application needs this, then you can enable it. I have not had a need for it since I have started working with CapRover.</p>
      <h3>App Configs Tab</h3>
      <p><strong>Environmental Variables — </strong>This is where you can put production environment variables that your app needs to run. They will be loaded in when the application is built.</p>
      <p><strong>Port Mapping — </strong>This allows you to map ports from an internal container to the host CapRover machine. This is good if you want specific ports publicly available. You can read more about this <a href="https://caprover.com/docs/app-configuration.html#port-mapping">here.</a></p>
      <p><strong>Instance Count — </strong>How many instances of the app that should run at the same time. The amount you can scale too is only limited by your hardware, and you should increase this if your application is starting to gain popularity.</p>
      <p><strong>Pre-deploy Script — </strong>This is a very advanced option, and you should almost never need it. You can read more about it <a href="https://caprover.com/docs/pre-deploy-script.html">here.</a></p>
      <h2 id="additional-features">Additional Features</h2>
      <h3>Monitoring</h3>
      <p>It is important to see how your app is behaving. If you are ever wondering is it eating up your memory or CPU? Or is your network connection slow? You can answer all these questions by visiting the Captain Monitoring menu from the CapRover dashboard.</p>
      <h3>NetData</h3>
      <p>You can enable NetData with a single click from the dashboard! <a href="https://www.netdata.cloud/agent/">NetData</a> is one of the most popular monitoring tools that tracks performance across your entire infrastructure in real-time. For more information about NetData visit the <a href="https://learn.netdata.cloud/">Docs</a>. NetData is great tool for us people who like applications with a great UI.</p>
      <figure><video src="/images/articles/caprover/18.mp4" poster="/images/articles/caprover/18-poster.png" autoPlay muted loop playsInline aria-label="NetData dashboard with live system charts"></video><figcaption>NetData Dashboard</figcaption></figure>
      <h3>Notifications</h3>
      <p>NetData offers multiple ways for you to receive notifications if something is going wrong with your server resource usage. This is a great way to respond quickly if something goes wrong.</p>
      <p>You can either enable monitoring through Email (SMTP), Slack, Telegram, or Push Bullet.</p>
      <h3>Docker Logs</h3>
      <p>Your application is deployed as a Docker service. For example, if your app name is hello-world you can view your logs by connecting to your server via SSH and run the following command:</p>
      <pre><code>{`$ docker service logs srv-captain--hello-world --since 60m --follow`}</code></pre>
      <p>This will give you the logs for the “hello-world” app for the last 60 minutes, as well as sending you any new logs that are created by that app.</p>
      <h3>Freshping</h3>
      <p>Another thing you may be interested in is Website Uptime monitoring that you have seen on multiple sites, like <a href="https://status.digitalocean.com/">Digital Ocean</a>. We are able to replicate it to a degree, using a service called <a href="https://www.freshworks.com/website-monitoring/">Freshping</a>. We won’t be digging super deep into how to set it up, but you can see an example <a href="http://status.sentrybot.io/">here</a>.</p>
      <h3>Clustering</h3>
      <p>The application that you just deployed is starting to gain some traction, and you are running into the issue of no longer being able to scale your application due to your CPU and Ram almost being maxed out, how can you add a a second or third server you may be asking.</p>
      <p>This is where clustering comes into play, where you can harness the power of multiple servers, all managed by your main CapRover server. Captain will handle setup and configure NGINX as a load balancer, and you just need to follow a few steps to gain access to all this power.</p>
      <p>To get started, you are going to need to have another server that you are going to add to the cluster. You will need SSH access for this server.</p>
      <p>The first thing you are going to need to do is to enable a Docker Registry through the CapRover dashboard. You can navigate here by logging into your CapRover server and clicking the “Cluster” tab on the left side.</p>
      <figure><img src="/images/articles/caprover/19.png" alt="CapRover cluster tab before a registry is added" loading="lazy" /><figcaption>before you add a registry to caprover</figcaption></figure>
      <p>Then, you are going to want to click “Add Self-Hosted Registry” and follow the popup to create your own registry. You can also use a remote registry, but that will not be covered in this guide.</p>
      <figure><img src="/images/articles/caprover/20.png" alt="CapRover cluster tab with a self-hosted Docker registry" loading="lazy" /><figcaption>docker self-hosted registry</figcaption></figure>
      <p>You should now see something similar to above.</p>
      <p>If you scroll down, you should see a section labeled “Nodes” and this is where we are going to add our new server.</p>
      <p>We are going to need to generate a private/public key on our server that has CapRover on it. First, you are going to want to ssh into your server that is running CapRover using the following command.</p>
      <pre><code>{`$ ssh user@remoteip
# for example
$ ssh root@172.34.312.43`}</code></pre>
      <p>Once inside, we are able to generate a pair of private and public keys on the remote machine. You can do this with the following command. You are able to just use the defaults that are prompted from you.</p>
      <pre><code>{`$ ssh-keygen`}</code></pre>
      <figure><img src="/images/articles/caprover/21.png" alt="Terminal walking through ssh-keygen prompts" loading="lazy" /><figcaption>ssh-keygen walkthrough</figcaption></figure>
      <p>This will create two files.</p>
      <p><code>/username/.ssh/id_rsa</code> and <code>/username/.ssh/is_rsa.pub</code></p>
      <p>We are going to need the contents of both of these files, so save them somewhere so that we can use them at a later time.</p>
      <p>Now, we are going to need to SSH into our new server. This is so we are able to add the public key that we just generated into our new servers “known hosts”. Once you are inside the new server, navigate to the following file.</p>
      <p><code>/username/.ssh/known_hosts</code></p>
      <p>Then, add the public key that we generated in previous step on a new line in this file with whatever editor you prefer.</p>
      <p>Once you have that step completed we can finally add our new server to the cluster. First, go back to the “Cluster” page on the dashboard and scroll down to “Nodes”. We now have all of the data that we need to attach a new node.</p>
      <p>You should only need to fill in two fields here as your CapRover IP Address should already be installed on the machine.</p>
      <p><strong>New node IP Address</strong>: This should be the IP address of the new server that you want to add as a node. You can generally find the IP address on the admin panel of whatever service you have the server registered with.</p>
      <p><strong>SSH Private Key for username</strong>: This is the private key that we generated a few steps before, that comes from the <code>id_rsa</code> file on your CapRover machine.</p>
      <p>If you followed all the previous steps correctly, you should be able to click “Join Cluster” and you should now see your new server added below as a worker node.</p>
      <p>You may be wondering what a “manager node” is. By default, your CapRover server will act as the manager node, and you should not need to add another one until you have added 3 worker nodes to your server. You can read more about docker nodes and swarms <a href="https://docs.docker.com/engine/swarm/how-swarm-mode-works/nodes/">here</a>.</p>
      <figure><img src="/images/articles/caprover/22.png" alt="CapRover form for adding a worker node to the cluster" loading="lazy" /><figcaption>add a node</figcaption></figure>
      <p>CapRover will manage everything from here, scaling your applications across both servers automatically and distributing traffic accordingly using the built in load balancer. If you want to learn more about CapRover clustering, you can check out the official docs <a href="https://caprover.com/docs/app-scaling-and-cluster.html">here</a>.</p>
      <h2 id="closing-thoughts">Closing Thoughts</h2>
      <p>Thanks for taking the time to read through CapRover: The Definitive Guide. We hope that you enjoyed it! If you want to see more by the authors, you can check out both of our respective mediums below.</p>
      <ul>
        <li><a href="https://medium.com/u/6bce0e57cfaf">Gary Frederick</a></li>
        <li><a href="https://medium.com/u/cb1e88319fb9">Ben</a></li>
      </ul>
      <h2 id="sources">Sources</h2>
      <ul>
        <li>CapRover Documentation — <a href="https://caprover.com/docs/get-started.html">caprover.com/docs/get-started.html</a></li>
        <li>NetData Documentation — <a href="https://learn.netdata.cloud/docs/agent">learn.netdata.cloud/docs/agent</a></li>
        <li>Docker Documentation — <a href="https://docs.docker.com/">docs.docker.com</a></li>
        <li>Digital Ocean Documentation — <a href="https://www.digitalocean.com/docs/">digitalocean.com/docs</a></li>
        <li>CapRover on AWS — <a href="https://fuzzyblog.io/blog/caprover/2019/11/10/using-caprover-on-aws.html">fuzzyblog.io/blog/caprover/2019/11/10/using-caprover-on-aws.html</a></li>
      </ul>
    </ArticlePage>
  );
}
